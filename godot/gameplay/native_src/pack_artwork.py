"""Validate and compile Dust Hunt's five-material extension art. No resampling/quantization."""
import argparse, base64, json, pathlib
from collections import Counter
from PIL import Image
here=pathlib.Path(__file__).resolve().parents[1]
names=dict(strawberry="Клубника",pear="Груша",orange="Апельсин",watermelon="Арбуз",icecream="Мороженое",cupcake="Кекс",donut="Пончик",cake="Торт",car="Автомобиль",train="Паровоз",plane="Самолёт",ship="Кораблик",balloon="Воздушный шар",tractor="Трактор",bus="Автобус",scooter="Самокат")
names.update(dict(bear="Медвежонок",hare="Зайчонок",rocket="Ракета",saturn="Сатурн",satellite="Спутник",rover="Луноход",astronaut="Космонавт",telescope="Телескоп",moonbase="Лунная база",ufo="Летающая тарелка",plant="Монстера",kettle="Чайник",lamp="Настольная лампа",books="Книги",armchair="Кресло",clock="Будильник",fireplace="Камин",mug="Кружка"))
multicolor=set("rocket saturn satellite rover astronaut telescope moonbase ufo plant kettle lamp books armchair clock fireplace mug".split())
from layout_reachability import finish_sets
def compile_pic(id,src):
    image=Image.open(src).convert("RGBA"); w,h=image.size
    if w!=h or w not in (192,224): raise ValueError(f"{id}: unexpected dimensions {w,h}")
    rgba=list(image.getdata()); rgb=Counter(p[:3] for p in rgba if p[3])
    if len(rgb) not in ((5,) if id in ("bear","hare") else (6,7)) or any(p[3] not in (0,255) for p in rgba) or len(rgba)==sum(rgb.values()):raise ValueError(f"{id}: wrong number of exact RGB colors or bad alpha")
    # Prefer exterior colors early in the initial rack. Every remaining one is still selectable.
    edges=Counter()
    for i,p in enumerate(rgba):
        x=i%w;y=i//w
        if p[3] and (x==0 or x==w-1 or y==0 or y==h-1 or any(rgba[i+d][3]==0 for d in (-1,1,-w,w))):
            edges[p[:3]]+=1
    palette=sorted(rgb,key=lambda p:(-edges[p],-rgb[p],p))
    # Material order is the dispatch rack's color order, NOT a change to the illustration.
    # Both reading-order and opposite-order robot launches run to zero residue in QA.
    orders={}; extras=here/"native_src/rack_orders_40.json"
    if extras.exists():orders.update(json.loads(extras.read_bytes()))
    rack_order=orders.get(id)
    if rack_order:palette=[palette[i] for i in rack_order]
    pix=bytes(255 if p[3]==0 else palette.index(p[:3]) for p in rgba)
    if min(rgb.values())<8:raise ValueError(f"{id}: material too small")
    r={"label":names[id],"width":w,"height":h,"tones":palette,"samples":base64.b64encode(pix).decode()}
    if len(rgb)>5:r["finishSets"]=finish_sets(pix,w,h,len(rgb))
    critical=here/"native_src/critical_gates_40.json"
    if critical.exists():
        gate=json.loads(critical.read_bytes()).get(id)
        if gate is not None:r["criticalGate"]=gate
    return r,[rgb[p] for p in palette]
def main():
    parser=argparse.ArgumentParser();parser.add_argument("--artwork-dir",type=pathlib.Path,default=here/"artwork");parser.add_argument("--partial",action="store_true");parser.add_argument("--output",type=pathlib.Path,default=here/"native_src/compiled_artwork.json");args=parser.parse_args()
    result={}
    for id in names:
        src=args.artwork_dir/(id+".png")
        if args.partial and not src.is_file():continue
        row,counts=compile_pic(id,src);result[id]=row;print(id,row["width"],sum(counts),counts)
    args.output.write_text(json.dumps(result,ensure_ascii=True,separators=(",",":")),encoding="ascii")
if __name__=="__main__":main()
