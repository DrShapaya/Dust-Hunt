"""R11 integrated matrix. A compact append-only JSONL per digest, one process
per case, bounded workers. Existing rows are resumed only for identical bytes.
Run in the integration checkout: python qa/r11_matrix.py ../integration-qa --workers 2
"""
import argparse, concurrent.futures as cf, hashlib, json, os, pathlib, re, subprocess as sp
p=argparse.ArgumentParser()
p.add_argument('out',type=pathlib.Path)
p.add_argument('--kernel',type=pathlib.Path)
p.add_argument('--baseline',type=pathlib.Path)
p.add_argument('--workers',type=int,default=2)
p.add_argument('--group',choices=['all','campaign','history','fixtures','smoke'],default='all')
p.add_argument('--cases',nargs='*',help='Override suite with mode|level|order')
a=p.parse_args()
root=pathlib.Path(__file__).resolve().parents[1]
reports=root.parent.parent
kernel=(a.kernel or root/'godot/gameplay/SandKernel.js').resolve()
digest=hashlib.sha256(kernel.read_bytes()).hexdigest()
baseline=(a.baseline or reports/'2026-12-25-R10-capacity-integration/physics-verification.json')
history=json.loads(baseline.read_text(encoding='utf-8-sig'))['results']
ids=json.loads(re.search(r'^const IDS = (\[.*\])', (root/'godot/menu/menu_store.gd').read_text(encoding='utf-8-sig'),re.M)[1])
assert len(ids)==len(set(ids))==40
historical=[(v['mode'],v['level'],v['order']) for v in history]
refs={(v['mode'],v['level'],v['order']):v for v in history}
quantities={v['level']:v['total'] for v in history if v['mode']=='legacy'}
assert len(historical)==102
campaign=[('campaign',x,o) for o in ('front','right','varied') for x in ids]
fixture_base=reports/'2026-12-24-capacity-R9/Independent-QA'
fixtures=[('fixture',str(fixture_base/f),o) for f in ('dual-ring-mask.json','quota-competition-mask.json') for o in ('normal','reverse','burst')]
smoke=[('campaign',i,o) for i,o in (('moonbase','front'),('kettle','front'),('satellite','right'),('fox','front'),('telescope','varied'))]
matrix=campaign+historical+fixtures if a.group=='all' else {'campaign':campaign,'history':historical,'fixtures':fixtures,'smoke':smoke}[a.group]
if a.cases:matrix=[tuple(z.split('|')) for z in a.cases]
out=a.out.resolve();out.mkdir(parents=True,exist_ok=True)
log=out/f'r11-{digest[:12]}.ndjson'
old={}
if log.exists():
 for line in log.read_text(encoding='utf8').splitlines():
  r=json.loads(line);assert r['digest']==digest
  old[(r['mode'],r['level'],r['order'])]=r
runner=root/'godot/gameplay/native_src/r11_integrated_matrix.cjs'
def run(q):
 mode,i,o=q
 try:
  r=sp.run(['node',str(runner),str(kernel),mode,i,o],capture_output=True,timeout=900,creationflags=getattr(sp,'BELOW_NORMAL_PRIORITY_CLASS',0))
  v=json.loads(r.stdout)
  assert v['digest']==digest and v['mode']==mode and v['level']==i and v['order']==o
  if mode!='fixture':
   expected=quantities[i]
   if v.get('total')!=expected: v.update(ok=False,error=f'authored material changed {v.get("total")} != {expected}')
  ref=refs.get(q)
  if ref:
   v['previousWin']=ref.get('win',ref.get('afterSettleSeconds'))
   v['previousEnd']=ref.get('gone')
  return v
 except Exception as e:
  return dict(mode=mode,level=i,order=o,digest=digest,ok=False,error=repr(e),stderr=(r.stderr.decode('utf8','replace')[-2800:] if 'r' in locals() else ''))
remaining=[q for q in matrix if q not in old]
print('matrix',len(matrix),'resume',len(matrix)-len(remaining),'sha',digest,flush=True)
with cf.ThreadPoolExecutor(max(1,min(4,a.workers))) as ex,log.open('a',encoding='utf8') as f:
 for task in cf.as_completed([ex.submit(run,q) for q in remaining]):
  r=task.result();old[(r['mode'],r['level'],r['order'])]=r
  f.write(json.dumps(r,separators=(',',':'),ensure_ascii=False)+'\n');f.flush()
  print('PASS' if r['ok'] else 'FAIL',r['mode'],pathlib.Path(r['level']).name,r['order'],r.get('win'),r.get('error'),flush=True)
good=sum(old[q]['ok'] for q in matrix)
print('COMPLETE',good,'/',len(matrix),'sha',digest,flush=True)
raise SystemExit(0 if good==len(matrix) else 1)
