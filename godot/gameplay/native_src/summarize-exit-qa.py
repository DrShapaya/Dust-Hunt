"""Summarize paired R10/R11 trajectories and surface all failures, including partial runs.
Usage: python summarize-exit-qa.py [through (default)|candidate] [--save]
Sources are the recorded R10 gate (release commit c530976) and independent real-scenario runners.
"""
import json,csv,statistics,sys,io
from pathlib import Path
w=Path(__file__).resolve().parents[3];reports=w.parents[1];qa=w.parent/'exit-qa'
variant=next((x for x in sys.argv[1:] if not x.startswith('--')),'through')
reference=json.loads((reports/'2026-12-25-R10-capacity-integration/physics-verification.json').read_text('utf-8-sig'))['results']
legacy=reports/'2026-12-24-route-fix-R7/R7C-opt-full'
pairs=[];err=[];missing=[];partial=[];out=[]
def rd(p):return json.loads(p.read_text('utf-8-sig'))
def duration(row):
 return row.get('afterSettleSeconds',row.get('win'))
def summed(rows,k):return round(sum(x.get(k,0) for x in rows),3)
for c in reference:
 mode,name,order=(c[k] for k in ('mode','level','order'));label=f'{mode}-{name}-{order}'
 p=qa/(variant+'-'+label+'.json')
 if not p.exists():missing.append(label);continue
 a=rd(p);s=a['result'].get('stats',a['result'].get('safety',{}));m=a['metrics']
 if not a['success']:err.append((label,a['err'][-550:]))
 if mode=='capacity':bt=c['win']
 else:
  log=legacy/(name+'-'+order+'.log');bt=None
  if log.exists():
   for ln in log.read_text(encoding='utf-8-sig',errors='replace').splitlines():
    if ln.startswith('PASS '):
     old=json.loads(ln[5:])
     if old.get('tick')==c['tick']:bt=duration(old)
  if bt is None:
   # When a different warm-up was used, recompute using this level's same seed
   # (validated by R10 recorded tick, and the same release runner's coast).
   b=qa/('baseline-'+label+'.json')
   if b.exists() and rd(b)['result'].get('tick')==c['tick']:bt=duration(rd(b)['result'])
   else:partial.append(label)
 t=duration(a['result']);pct=(t/bt-1)*100 if a['success'] and t and bt else None
 if pct is not None:pairs.append((pct,label,bt,t))
 rows={'case':label,'ok':a['success'],'base_secs':round(bt,3) if bt else None,'after_secs':round(t,3) if t else None,'delta_pct':round(pct,2) if pct is not None else None,'gone_secs':a['result'].get('gone'),'reverse_dist':summed(m,'back'),'road_dist':summed(m,'distance'),'onsite_exit_secs_sum':summed(m,'roadS'),'terminal_idle_secs_sum':summed(m,'idleS'),'terminal_heading_rad_sum':summed(m,'headingRotation'),'gear_flips':summed(m,'flips'),'turn_reversals':summed(m,'spinReversals')}
 for k in ['intentionalActiveOverlaps','intentionalExitOverlaps','activeHits','pair','sand','denseFrames','exitDenseFrames','strictExitNew']:rows[k]=s.get(k,0)
 out.append(rows)
print(variant,'available',len(out),'/',len(reference),'successful',sum(x['ok'] for x in out),'failures',len(err),'timings paired',len(pairs))
if pairs:
 print('time delta %, median',round(statistics.median(x[0] for x in pairs),2),'range',round(min(pairs)[0],2),round(max(pairs)[0],2),'faster',sum(x[0]<-0.01 for x in pairs),'equal',sum(abs(x[0])<=0.01 for x in pairs),'slower',sum(x[0]>.01 for x in pairs))
 print('slowest differences',[(round(a,2),b,round(c,2),round(d,2)) for a,b,c,d in sorted(pairs,reverse=True)[:5]])
print('contacts',{k:sum(x[k] for x in out) for k in ['intentionalActiveOverlaps','intentionalExitOverlaps','activeHits','pair','sand','denseFrames','exitDenseFrames','strictExitNew']})
if missing:print('not finished:',len(missing))
if partial:print('unpaired recorded timing:',partial)
for k,s in err:print('FAIL',k,s)
if '--save' in sys.argv and out:
 dest=qa/(variant+'-trajectory-summary.csv')
 with dest.open('w',encoding='utf-8-sig',newline='') as f:
  wr=csv.DictWriter(f,fieldnames=out[0].keys());wr.writeheader();wr.writerows(out)
 print('CSV:',dest)
