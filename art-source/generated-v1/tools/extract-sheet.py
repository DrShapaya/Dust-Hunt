"""Extract cells from a generated raster sheet. Never synthesize illustration geometry.
Requires Python 3, Pillow, numpy, scipy. Examples and failure policy in README.md.
"""
import argparse,json,hashlib
from pathlib import Path
import numpy as np
from PIL import Image,ImageOps,ImageDraw
from scipy import ndimage as nd
def swatch(v):return '#'+''.join('%02x'%int(x) for x in v)
def bgcolor(c):return np.array(bytes.fromhex(c.lstrip('#')) and list(bytes.fromhex(c.lstrip('#'))),dtype=float)
def edge_clean(im,mode,bg,tol):
 a=np.array(im,dtype=np.uint8); rgb=a[:,:,:3].astype(float); alpha=a[:,:,3].copy()
 if mode=='alpha' or (mode=='auto' and np.mean(alpha<10)>.015):
  if not np.any(alpha<10):raise ValueError('No transparent background in alpha mode.')
  return im.copy(),{'mode':'existing alpha'}
 if bg is None:bg='#ffffff'
 border=np.concatenate([rgb[0],rgb[-1],rgb[:,0],rgb[:,-1]],axis=0)
 color=np.median(border,axis=0) if bg is None else bgcolor(bg)
 dist=np.linalg.norm(rgb-color,axis=2)
 if np.mean(np.linalg.norm(border-color,axis=1)<tol)<.87:raise ValueError('Border not a flat background: adjust grid/gutter, supply transparent sheet or manually masked RGBA. No guessing at textured background.')
 cand=dist<tol; seed=np.zeros_like(cand);seed[0]=cand[0];seed[-1]=cand[-1];seed[:,0]=cand[:,0];seed[:,-1]=cand[:,-1]
 exterior=nd.binary_propagation(seed,mask=cand)
 if not np.any(exterior) or np.mean(exterior)>.985:raise ValueError('No substantial distinct subject.')
 alpha[exterior]=0
 # Recover an edge matte by fitting the composited edge to a nearest opaque source
 # colour and the measured matte. Operate only 2 px inward from connected exterior.
 boundary=nd.binary_dilation(exterior,iterations=2)&~exterior
 inside=~exterior & ~boundary
 near=nd.distance_transform_edt(~inside,return_distances=False,return_indices=True)
 fg=rgb[tuple(near)];delta=fg-color; power=np.sum(delta*delta,axis=2)
 coverage=np.clip(np.sum((rgb-color)*delta,axis=2)/np.maximum(power,1),0,1)
 pred=color+coverage[:,:,None]*delta
 ok=boundary&(power>tol**2)&(np.linalg.norm(rgb-pred,axis=2)<10)
 alpha[ok]=np.minimum(alpha[ok],np.rint(coverage[ok]*255).astype('uint8'))
 # Decontaminate only fitted partial-alpha pixels; exact opaque interior is untouched.
 partial=ok&(alpha>0)&(alpha<254);a[:,:,:3][partial]=np.rint(fg[partial]).clip(0,255).astype('uint8')
 a[:,:,3]=alpha
 return Image.fromarray(a),{'mode':'edge-connected flat matte','rgb':swatch(color),'exterior_fraction':round(float(exterior.mean()),4)}
def crop(im):
 mask=np.asarray(im.getchannel('A'))>15;ys,xs=np.where(mask)
 if xs.size==0:raise ValueError('No visible pixels.')
 if xs.min()==0 or ys.min()==0 or xs.max()==im.width-1 or ys.max()==im.height-1:raise ValueError('Subject touches cell boundary: do not auto-crop a cut-off or overlapping illustration.')
 box=(max(0,int(xs.min())-3),max(0,int(ys.min())-3),min(im.width,int(xs.max())+4),min(im.height,int(ys.max())+4))
 return im.crop(box),box
def square(im,size,pad):
 portion=round(size*(1-2*pad));art=ImageOps.contain(im,(portion,portion),Image.Resampling.LANCZOS)
 c=Image.new('RGBA',(size,size)); c.alpha_composite(art,((size-art.width)//2,(size-art.height)//2));return c
def mask_image(im,k,minis,colors=None):
 arr=np.array(im);mask=arr[:,:,3]>=128;pts=arr[:,:,:3][mask]
 if len(pts)<k:raise ValueError('Insufficient coverage for palette.')
 if colors:palette=np.array([bgcolor(c) for c in colors],np.float64)
 else:
  flat=Image.fromarray(pts.reshape(-1,1,3)).quantize(colors=k,method=Image.Quantize.MEDIANCUT,dither=Image.Dither.NONE)
  palette=np.array(flat.getpalette()[:k*3],float).reshape(-1,3)
 for i in range(0 if colors else 8):
  dif=pts[:,None,:].astype(float)-palette[None,:,:];labels=np.argmin((dif**2).sum(2)*1,axis=1)
  palette=np.array([pts[labels==j].mean(0) if np.any(labels==j) else palette[j] for j in range(k)])
 ds=((pts[:,None,:]-palette[None,:,:])**2).sum(2)
 indices=np.full(mask.shape,-1,dtype=np.int16);indices[mask]=np.argmin(ds,axis=1)
 # Remove isolated sub-game-cell quantization artifacts from mask only; do not modify preview.
 for _ in range(2):
  for j in range(k):
   components,n=nd.label(indices==j);sizes=np.bincount(components.ravel())
   for l in np.flatnonzero((sizes<minis)&(sizes>0)):
    if l==0:continue
    region=components==l;nb=indices[nd.binary_dilation(region)&~region];nb=nb[nb>=0]
    if nb.size:indices[region]=np.bincount(nb).argmax()
 counts=[int(np.sum(indices==j)) for j in range(k)]
 if min(counts)<max(minis,24):print('Palette diagnostics', counts, palette, flush=True);raise ValueError('One palette tone too small or absent: supply curated --palettes JSON or select another sheet.')
 png=np.zeros_like(arr);rgb=np.rint(palette).clip(0,255).astype('uint8');png[:,:,:3][mask]=rgb[indices[mask]];png[:,:,3][mask]=255
 return Image.fromarray(png),{'colors':list(map(swatch,rgb)),'counts':counts}
def main():
 ap=argparse.ArgumentParser();ap.add_argument('sheet',type=Path);ap.add_argument('--out',type=Path,required=True);ap.add_argument('--grid',required=True,help='columns x rows');ap.add_argument('--ids',required=True,help='comma-separated row-major');ap.add_argument('--colors',type=int,choices=[5,6,7],default=6);ap.add_argument('--palettes',type=Path);ap.add_argument('--bg-mode',choices=['auto','alpha','flat'],default='auto');ap.add_argument('--bg',help='#RRGGBB for flat background');ap.add_argument('--tolerance',type=float,default=16);ap.add_argument('--inset',type=int,default=0);ap.add_argument('--pad',type=float,default=.05);ap.add_argument('--mask-size',type=int,default=224);ap.add_argument('--preview-size',type=int,default=512);ap.add_argument('--min-island',type=int,default=10);a=ap.parse_args()
 cols,rows=map(int,a.grid.lower().split('x'));ids=a.ids.split(',')
 if cols<1 or rows<1 or len(ids)!=cols*rows or len(set(ids))!=len(ids) or any(not id.isidentifier() or not id.isascii() for id in ids):raise ValueError('IDs/grid mismatch or invalid ID.')
 if not (0<=a.pad<.28 and a.inset>=0):raise ValueError('Invalid margins.')
 src=ImageOps.exif_transpose(Image.open(a.sheet)).convert('RGBA');pals=json.loads(a.palettes.read_text('utf8')) if a.palettes else {};records=[];cards=[]
 if a.out.exists() and any(a.out.iterdir()):raise ValueError('Choose an empty output folder; will not overwrite artwork.')
 # Follow real transparent/white separator corridors near the nominal grid lines.
 # A sheet with no clear corridor is rejected, never merged or split by guess.
 sheet_array=np.asarray(src);alpha_mode=a.bg_mode=='alpha' or (a.bg_mode=='auto' and np.mean(sheet_array[:,:,3]<10)>.015)
 fg=(sheet_array[:,:,3]>18) if alpha_mode else (np.linalg.norm(sheet_array[:,:,:3].astype(float)-bgcolor(a.bg or '#ffffff'),axis=2)>a.tolerance)
 def cuts(length,n,projection):
  result=[0]
  for i in range(1,n):
   middle=length*i/n;rad=.24*length/n;candidates=np.arange(max(1,round(middle-rad)),min(length-1,round(middle+rad))+1)
   clean=candidates[projection[candidates]==0]
   if not len(clean):raise ValueError('No fully clear separator near grid boundary: inspect manually; no cross-cell merging.')
   result.append(int(clean[np.argmin(abs(clean-middle))]))
  return result+[length]
 xs=cuts(src.width,cols,fg.sum(0));ys=cuts(src.height,rows,fg.sum(1))
 for j,id in enumerate(ids):
  c,r=j%cols,j//cols;inset=a.inset;box=(xs[c]+inset,ys[r]+inset,xs[c+1]-inset,ys[r+1]-inset)
  cell=src.crop(box);cut,how=edge_clean(cell,a.bg_mode,a.bg,a.tolerance);master,bounds=crop(cut)
  components,num=nd.label(np.asarray(master)[:,:,3]>64);areas=np.bincount(components.ravel())[1:];substantial=areas[areas>max(32,areas.max()*.035)]
  if len(substantial)!=1:raise ValueError(id+': multiple substantial disconnected objects; manual review required, no merge.')
  how['connected_components']=num;how['substantial_objects']=len(substantial)
  prev=square(master,a.preview_size,a.pad)
  colors=pals.get(id); k=len(colors) if colors else a.colors
  if k not in [5,6,7]:raise ValueError('Palette must contain 5,6,7 colors.')
  mask,mstats=mask_image(square(master,a.mask_size,a.pad),k,a.min_island,colors);cards.append((id,master,prev,mask))
  records.append(dict(id=id,cell=box,subject=bounds,master_size=master.size,matte=how,mask=mstats))
 # Commit only after every cell validates.
 for sub in ['masters','previews','game']:(a.out/sub).mkdir(parents=True,exist_ok=True)
 sheet=Image.new('RGB',(cols*240,rows*265),'#e9dfcf'); d=ImageDraw.Draw(sheet)
 for j,(id,master,prev,mask) in enumerate(cards):
  master.save(a.out/'masters'/(id+'.png'));prev.save(a.out/'previews'/(id+'.webp'),lossless=True,method=4);mask.save(a.out/'game'/(id+'.png'));thumb=prev.resize((225,225),Image.Resampling.LANCZOS);x=j%cols*240;y=j//cols*265;sheet.paste(thumb,(x+7,y),thumb);d.text((x+15,y+231),id,fill='#483829')
 sheet.save(a.out/'contact.png');(a.out/'report.json').write_text(json.dumps({'sheet_sha256':hashlib.sha256(a.sheet.read_bytes()).hexdigest(),'sheet_size':src.size,'grid':[cols,rows],'cells':records},ensure_ascii=False,indent=2),'utf8')
if __name__=='__main__':main()

