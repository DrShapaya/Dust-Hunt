from pathlib import Path
import numpy as np
from PIL import Image,ImageDraw
from scipy import ndimage as nd
import runpy,json,hashlib
q=Path(__file__).resolve().parents[1];lib=runpy.run_path(str(q/'tools/extract-sheet.py'))
sets={'animals':'bear hare','food':'strawberry pear orange watermelon icecream cupcake donut cake','transport':'car train plane ship balloon tractor bus scooter','space':'rocket saturn satellite rover astronaut telescope moonbase ufo','home':'plant kettle lamp books armchair clock fireplace mug'}
import sys
for group,words in sets.items():
 if len(sys.argv)>1 and group not in sys.argv[1:]: continue
 ids=words.split();cols=2 if group=='animals' else 4;rows=len(ids)//cols;src=q/'sheets'/(group+'.png');a=np.array(Image.open(src).convert('RGBA'));al=a[:,:,3]
 labels,n=nd.label(al>=112);sizes=np.bincount(labels.ravel());big=np.flatnonzero(sizes>=6000);big=big[big!=0];boxes=nd.find_objects(labels)
 assert len(big)==len(ids),(group,len(big))
 ordered=sorted(big,key=lambda j:(boxes[j-1][0].start+boxes[j-1][0].stop)/2)
 ordered=[v for i in range(rows) for v in sorted(ordered[i*cols:(i+1)*cols],key=lambda j:boxes[j-1][1].start)]
 dest=q/group
 for name in ['masters','previews','game']:(dest/name).mkdir(parents=True,exist_ok=True)
 s1=Image.new('RGB',(cols*240,rows*264),'white');s2=s1.copy();report=[]
 for j,(id,nr) in enumerate(zip(ids,ordered)):
  y,x=boxes[nr-1];x0=max(0,x.start-8);y0=max(0,y.start-8);x1=min(a.shape[1],x.stop+8);y1=min(a.shape[0],y.stop+8)
  cell=a[y0:y1,x0:x1].copy(); lab=labels[y0:y1,x0:x1];c=cell[:,:,3].copy();core=(lab==nr)
  # Edge condition is based only on native artwork alpha. Non-art shadow tints
  # below alpha 10 are never added back. Internal transparent holes remain intact.
  extended=nd.binary_dilation(core,iterations=3)&(c>10)
  inside=nd.binary_erosion(core,iterations=2)
  coverage=np.clip((c.astype(float)-10)/240,0,1);coverage[inside]=1;coverage[~extended]=0
  cell[:,:,3]=np.rint(coverage*255).astype('uint8');cell[cell[:,:,3]==0]=0
  im=Image.fromarray(cell); im=im.crop(im.getbbox()); prev=lib['square'](im,512,.045)
  k=(6 if j%2==0 else 7) if group in ['space','home'] else (5 if group=='animals' else 6)
  from PIL import ImageFilter
  small=lib['square'](im,224,.045);arr=np.array(small);maskarea=arr[:,:,3]>=128
  med=np.array(small.convert('RGB').filter(ImageFilter.MedianFilter(3)));arr[:,:,:3][maskarea]=med[maskarea];small=Image.fromarray(arr)
  pts=med[maskarea].astype(float); bins=(pts//16).astype(int); keys,inv,counts=np.unique(bins,axis=0,return_inverse=True,return_counts=True)
  colors=np.vstack([np.bincount(inv,weights=pts[:,j],minlength=len(keys))/counts for j in range(3)]).T
  good=counts>=max(6,int(len(pts)*.001));col=colors[good];weight=counts[good]
  seeds=[int(weight.argmax())]
  for step in range(1,k):
   err=np.min(np.sum((col[:,None]-col[seeds][None,:])**2,axis=2),axis=1)
   seeds.append(int((err*weight**.35).argmax()))
  palette=col[seeds]
  for it in range(8):
   idx=np.argmin(((pts[:,None]-palette[None])**2).sum(2),axis=1)
   palette=np.array([pts[idx==j].mean(0) if np.any(idx==j) else palette[j] for j in range(k)])
  colors=[lib['swatch'](np.rint(c)) for c in palette]
  if id=='kettle': colors=['#fae3c3','#b84829','#918337','#f1af2d','#e7672d','#eeca9b','#e2b586']
  mask,stats=lib['mask_image'](small,k,8,colors)
  im.save(dest/'masters'/(id+'.png'));prev.save(dest/'previews'/(id+'.webp'),lossless=True,method=4);mask.save(dest/'game'/(id+'.png'))
  for sheet,pic in [(s1,prev),(s2,mask)]:
   thumb=pic.resize((224,224),Image.Resampling.LANCZOS if sheet is s1 else Image.Resampling.NEAREST);cx=j%cols*240;cy=j//cols*264;sheet.paste(thumb,(cx+8,cy),thumb);ImageDraw.Draw(sheet).text((cx+12,cy+232),id,fill='#443b35')
  report.append(dict(id=id,palette=stats,source_bounds=[int(x.start),int(y.start),int(x.stop),int(y.stop)],core_pixels=int(core.sum()),interior_promoted=int(inside.sum()),alpha_zero_fraction=float((cell[:,:,3]==0).mean())))
 s1.save(dest/'white-preview.png');s2.save(dest/'game-contact.png');(dest/'report.json').write_text(json.dumps({'origin_sha256':hashlib.sha256(src.read_bytes()).hexdigest(),'items':report},indent=2),'utf8');print('READY',group,flush=True)
