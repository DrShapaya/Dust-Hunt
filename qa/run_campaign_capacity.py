"""Parallel deterministic replay audit. Python 3 + Node. No packages, no device.
Run from any directory: python qa/run_campaign_capacity.py /path/to/QA --workers 4.
Use --kernel /path/to/repacked/SandKernel.js to audit the integrated version.
"""
import argparse, concurrent.futures as cf, json, os, pathlib, re, subprocess as sp
p=argparse.ArgumentParser()
p.add_argument('out',type=pathlib.Path)
p.add_argument('--workers',type=int,default=3)
p.add_argument('--kernel',type=pathlib.Path)
p.add_argument('--policies',nargs='+',choices=['front','right','left','varied'],default=['front','right','varied'])
args=p.parse_args()
root=pathlib.Path(__file__).resolve().parents[1]
env=dict(os.environ)
if args.kernel: env['DUST_TEST_KERNEL']=str(args.kernel.resolve())
runner=str(root/'godot/gameplay/native_src/campaign_capacity_test.cjs')
kernel=pathlib.Path(env.get('DUST_TEST_KERNEL',root/'godot/gameplay/SandKernel.js'))
out=args.out.resolve();out.mkdir(parents=True,exist_ok=True)
if any((out/n).exists() for n in ('inventory.json','results.ndjson')):
    p.error('Choose an empty/new QA directory; existing evidence is not overwritten')
inv=json.loads(sp.check_output(['node',runner,'--inventory'],env=env))
(out/'inventory.json').write_text(json.dumps(inv,separators=(',',':')),encoding='utf8')
work=[(x['id'],policy) for policy in args.policies for x in inv]
def run(case):
    i,policy=case
    r=sp.run(['node',runner,i,policy],env=env,capture_output=True,creationflags=getattr(sp,'BELOW_NORMAL_PRIORITY_CLASS',0))
    try: return json.loads(r.stdout)
    except (ValueError,TypeError): return dict(id=i,policy=policy,ok=False,error=r.stderr.decode('utf8',errors='replace')[-1000:])
bad=0;good=0
with cf.ThreadPoolExecutor(max(1,min(8,args.workers))) as ex, (out/'results.ndjson').open('w',encoding='utf8') as f:
    for v in cf.as_completed([ex.submit(run,x) for x in work]):
        r=v.result();f.write(json.dumps(r,separators=(',',':'))+'\n');f.flush()
        good+=int(r['ok']);bad+=int(not r['ok'])
        if not r['ok']: print('FAIL',r['id'],r['policy'],flush=True)
print('complete',good,'fail',bad,'kernel',kernel)
raise SystemExit(1 if bad else 0)
