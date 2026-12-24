from pathlib import Path
import numpy as np
from PIL import Image,ImageDraw,ImageFont
from scipy import ndimage as nd
import json,sys,hashlib
out=Path(sys.argv[1]);project=Path(sys.argv[2]);rows=json.loads((out/'capture-log.json').read_text(encoding='utf-8'))
assert len(rows)==40
qa=out/'qa';d=out/'menu/assets/sand_album'
sheet=Image.new('RGB',(1400,8*204),'#f2e7d5');draw=ImageDraw.Draw(sheet);font=ImageFont.truetype(r'C:\Windows\Fonts\segoeuib.ttf',16)
import re,base64
kernel=(project/'gameplay/SandKernel.js').read_text(encoding='utf-8')
decoder=json.JSONDecoder()
def read_const(key):return decoder.raw_decode(kernel.split('const '+key+' = ',1)[1])[0]
legacy=read_const('sandWoodlandMasks');legacy['fox']=read_const('sandFoxMask')
checks=[]
for i,row in enumerate(rows):
 id=row['id'];p=d/(id+'.webp');im=Image.open(p).convert('RGBA');assert im.size==(768,768)
 a=np.array(im);m=a[:,:,3]>127;b=bounds=Image.fromarray(m).getbbox();inner=nd.binary_erosion(m,iterations=6)
 lum=a[:,:,:3].astype(float)@np.array([.2126,.7152,.0722]);hf=lum-nd.gaussian_filter(lum,1.3);energy=float(np.sqrt((hf[inner]**2).mean()))
 detail={'id':id,'bytes':p.stat().st_size,'sha256':hashlib.sha256(p.read_bytes()).hexdigest(),'internal_sand_rms':round(energy,2),'palette_size':row['palette_size'],'grains':row['grains'],'bounds':b}
 src=project/'gameplay/artwork'/(id+'.png')
 if id in legacy or src.exists():
  if id in legacy:
   item=legacy[id];samples=np.frombuffer(base64.b64decode(item['samples']),np.uint8).reshape(item['height'],item['width']);src=Image.fromarray(((samples!=255)*255).astype(np.uint8))
  else:src=Image.open(src).convert('RGBA').getchannel('A')
  ref=src.crop(src.getbbox()).resize((b[2]-b[0],b[3]-b[1]),Image.Resampling.NEAREST);ref=np.asarray(ref)>127;crop=m[b[1]:b[3],b[0]:b[2]]
  detail['silhouette_IoU']=round(float((crop&ref).sum()/(crop|ref).sum()),4)
  interior=nd.binary_erosion(ref,iterations=7);detail['uncovered_inside_authored_7px_pct']=round(float((interior&~crop).sum()/max(1,interior.sum())*100),4)
 assert b[0]>0 and b[1]>0 and b[2]<768 and b[3]<768 and energy>1.
 thumb=im.resize((176,176),Image.Resampling.LANCZOS);x=i%5*280+52;y=i//5*204;sheet.paste(thumb,(x,y),thumb);draw.text((x+88,y+180),id,anchor='mt',font=font,fill='#493d35');checks.append(detail)
sheet.save(qa/'contact-40.jpg',quality=92)
ids=['fox','orange','balloon','saturn','armchair'];sheet=Image.new('RGB',(5*280,415),'#f2e7d5');draw=ImageDraw.Draw(sheet)
for i,id in enumerate(ids):
 im=Image.open(d/(id+'.webp')).convert('RGBA');t=im.resize((270,270),Image.Resampling.LANCZOS);sheet.paste(t,(i*280+5,0),t)
 a=np.asarray(im);mask=a[:,:,3]>250;yy,xx=np.unravel_index(nd.distance_transform_edt(mask).argmax(),mask.shape);patch=im.crop((xx-58,yy-58,xx+58,yy+58));sheet.paste(patch,(i*280+82,277),patch);draw.text((i*280+140,397),id,font=font,fill='#493d35',anchor='mt')
sheet.save(qa/'detail-5.png');(qa/'checks.json').write_text(json.dumps(checks,indent=2));print('verified',len(checks),'bytes',sum(r['bytes'] for r in checks),'lowest RMS',min(r['internal_sand_rms'] for r in checks),'IoU min',min(r.get('silhouette_IoU',1) for r in checks),'uncovered max',max(r.get('uncovered_inside_authored_7px_pct',0) for r in checks))
