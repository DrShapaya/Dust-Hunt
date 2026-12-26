from pathlib import Path
import subprocess as S,sys,json,concurrent.futures as cf,os,time
w=Path(__file__).resolve().parents[3]; reports=w.parents[1]; q=reports/'2026-12-24-capacity-R9'; d=reports/'QA-20261224-FINAL4/reproduce'; pack=w/'godot/gameplay/native_src'
OUT=w.parent/'exit-qa';OUT.mkdir(exist_ok=True)
modes,sets=sys.argv[1:3]
for var in modes.split(','):
 obs=OUT/(var+'.js'); S.run(['node',str(pack/'exit-qa-observer.cjs'),str(q/'R9-scalable-final-independent.js'),str(obs),var],check=True)
work=[]
if sets=='full':
 for pair in json.loads((d/'historical-R7.json').read_text('utf-8-sig'))['cases']:work.append(('legacy',*pair.split()))
 work.extend(('capacity',l,o) for l in ['fox','satellite','telescope'] for o in ['normal','reverse','burst','left'])
elif sets=='smoke':
 work=[('legacy','fox','normal'),('capacity','satellite','normal'),('capacity','telescope','reverse'),('legacy','mug','reverse'),('capacity','fox','normal')]
else: work=[tuple(i.split(':')) for i in sets.split(',')]
def run(c):
 var,mode,l,o=c; k=f'{var}-{mode}-{l}-{o}';obs=OUT/(var+'.js')
 if mode=='legacy': args=['node',str(d/('independent-extra.cjs' if o in ('mixed','shift') else 'independent-driver.cjs')),l,o,str(obs),str(d/'compiled_artwork.json')]
 else:args=['node',str(q/'run-real-capacity.cjs'),str(obs),'trial:'+l,o,str(OUT/(k+'.temp.json'))]
 t=time.monotonic();z=S.run(args,cwd=OUT,capture_output=True,text=True,encoding='utf8',errors='replace',creationflags=S.BELOW_NORMAL_PRIORITY_CLASS)
 lines=z.stdout.splitlines();metrics=next((json.loads(x[13:]) for x in lines if x.startswith('EXIT_METRICS ')),[])
 if mode=='legacy':res=next((json.loads(x[5:]) for x in lines if x.startswith('PASS ')),{}); success=z.returncode==0 and bool(res)
 else:
  pp=OUT/(k+'.temp.json')
  if pp.is_file():
   rr=json.loads(pp.read_text());pp.unlink();res={x:rr[x] for x in ('reason','win','gone','safety')};success=rr['reason']=='complete' and not any(rr['safety'].get(x,0) for x in ('pair','sand','denseFrames','activeHits','strictExitNew','exitDenseFrames'))
  else:res={};success=False
 rec=dict(key=k,variant=var,mode=mode,level=l,order=o,success=success,secs=round(time.monotonic()-t,2),result=res,metrics=metrics,err=(z.stderr+z.stdout[-700:])[-1400:] if not success else '')
 (OUT/(k+'.json')).write_text(json.dumps(rec))
 print(k,success,len(metrics),round(sum(x['back'] for x in metrics),1),rec['secs'],flush=True)
cases=[(v,*c) for c in work for v in modes.split(',') if not (OUT/('-'.join([v,*c])+'.json')).exists()]
with cf.ThreadPoolExecutor(max_workers=int(sys.argv[3]) if len(sys.argv)>3 else 2) as pool:list(pool.map(run,cases))
