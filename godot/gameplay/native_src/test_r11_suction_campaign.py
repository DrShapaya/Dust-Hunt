"""DS-PC historian-based QA. Two Node workers, no device or source edits.
Uses the original accepted survey and its off-kernel contact observer. Keeps a
small row per run; only temporary full capacity traces exist while processing.
"""
import json,sys,hashlib,subprocess,re,concurrent.futures,tempfile,os
from pathlib import Path
w=Path.cwd(); R=w.parent.parent; d=R/'QA-20261224-FINAL4/reproduce'; trial=R/'2026-12-24-capacity-R9/run-real-capacity.cjs'; obs=Path(os.environ.get('R11_OBSERVER',str(w.parent/'suction-qa-observer.tmp.js')))
# The original observer contains only safety instrumentation; regenerate its
# gameplay from exactly the same R10 and R11 transforms as the production file.
if 'R11_OBSERVER' not in os.environ:
 code="const fs=require('fs');const a=fs.readFileSync(process.argv[1],'utf8'),q=require('./godot/gameplay/native_src/r9_capacity/apply-r10-trial.cjs')(a),r=require('./godot/gameplay/native_src/r11_suction_access.cjs')(q);fs.writeFileSync(process.argv[2],r);"
 subprocess.run(['node','-e',code,str(R/'2026-12-24-capacity-R9/R9-scalable-final-independent.js'),str(obs)],cwd=w,check=True)
ref=json.loads((R/'2026-12-25-R10-capacity-integration/physics-verification.json').read_text(encoding='utf-8-sig'))
base={(p['mode'],p['level'],p['order']):p for p in ref['results']};argv=sys.argv[1:]
if not argv:argv=['capacity:fox:burst','legacy:mug:normal','legacy:ship:normal','capacity:satellite:normal','capacity:telescope:reverse','legacy:fox:normal','legacy:clock:normal','legacy:satellite:normal','legacy:telescope:reverse','legacy:plant:reverse','legacy:donut:normal','capacity:fox:normal']
cases=list(base) if argv==['all'] else [tuple(c.split(':')) for c in argv]
def run(q):
 mode,i,o=q; b=base[q]
 def launch(args):return subprocess.run(['node',*[str(x) for x in args]],cwd=w,stdout=subprocess.PIPE,stderr=subprocess.STDOUT,encoding='utf8',timeout=650,creationflags=subprocess.BELOW_NORMAL_PRIORITY_CLASS)
 if mode=='legacy':
  p=launch([d/('independent-extra.cjs' if o in ('mixed','shift') else 'independent-driver.cjs'),i,o,obs,d/'compiled_artwork.json'])
  m=re.search(r'^PASS (.*)$',p.stdout,re.M)
  if not m:return {'case':q,'error':p.stdout[-800:]}
  v=json.loads(m[1]);s=v['stats'];bt=b['tick'];nt=v['tick'];t=v['afterSettleSeconds'];tb=t+(bt-nt)/90
 else:
  with tempfile.TemporaryDirectory(prefix='r11suction-',dir=w.parent) as temp:
   out=Path(temp)/'trial.json';p=launch([trial,obs,'trial:'+i,o,out])
   if not out.exists():return {'case':q,'error':p.stdout[-400:]}
   v=json.loads(out.read_text());s=v['safety'];t=v['win'];tb=b['win']
   if not (v['reason']=='complete' and len(set(x[2] for x in v['captures']))==len(v['captures'])==v['initial'] and all(j['accepted']==j['quota'] and not j['reserved'] and j['phase']=='gone' for j in v['ledger']['jobs']) and not any(v['ledger']['stock']) and v['ledger']['free']==5):return {'case':q,'error':[v['reason'],v['ledger']['stock'],v['ledger']['free'],len(v['captures'])]}
 return {'case':q,'total':b['total'],'beforeSec':round(tb,2),'afterSec':round(t,2),'pct':round((t/tb-1)*100,1),'violations':{k:v for k,v in s.items() if k in ('denseFrames','exitDenseFrames','strictExitNew','pair','activeHits','sand') and v}}
with concurrent.futures.ThreadPoolExecutor(2) as pool:
 for f in concurrent.futures.as_completed([pool.submit(run,q) for q in cases]):
  try:v=f.result()
  except Exception as e:v={'error':repr(e)}
  print(json.dumps(v),flush=True)
