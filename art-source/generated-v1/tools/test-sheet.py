from pathlib import Path
import tempfile,subprocess,sys
from PIL import Image,ImageDraw
root=Path(tempfile.mkdtemp(prefix='DustExtractQA_'))
tool=Path(__file__).parent/'extract-sheet.py'
for grid in ['4x2','2x1']:
 c,r=map(int,grid.split('x'))
 for mode in ['alpha','flat']:
  canvas=Image.new('RGBA',(c*130,r*140),(255,255,255,0 if mode=='alpha' else 255))
  d=ImageDraw.Draw(canvas)
  for j in range(c*r):
   x=130*(j%c)+14;y=140*(j//c)+13
   d.ellipse((x,y,x+100,y+110),fill='#59364A')
   for k,color in enumerate(['#DE5468','#EF955B','#76BA99','#447B91']):
    d.rectangle((x+14+k*18,y+24,x+29+k*18,y+82),fill=color)
   d.ellipse((x+36,y+42,x+53,y+59),fill='#FFFFFF')
  src=root/(grid+mode+'.png');canvas.save(src)
  dest=root/(grid+mode);args=[sys.executable,str(tool),str(src),'--out',str(dest),'--grid',grid,'--ids',','.join('cell'+str(i) for i in range(c*r)),'--colors','6','--bg-mode',mode]
  subprocess.run(args,check=True)
  master=Image.open(dest/'masters/cell0.png')
  assert sum(1 for R,G,B,A in master.getdata() if (R,G,B,A)==(255,255,255,255))>70
  assert len(list((dest/'game').glob('*.png')))==c*r
  ia=Image.open(dest/'game/cell0.png');assert len(ia.getcolors())==7
  print(grid,mode,'ID count, palette, interior white PASS')
print(root)
