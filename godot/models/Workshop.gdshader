shader_type spatial;
render_mode cull_disabled,unshaded;
#include "res://models/baked_shadow.gdshaderinc"
uniform int kind = 0;
uniform float night : hint_range(0,1)=0.;
uniform sampler2D picture : source_color, filter_linear_mipmap,repeat_disable;
varying vec3 final_c;
varying vec3 world_p;
varying vec3 world_n;
float hash21(vec2 x){return fract(sin(dot(x,vec2(31.7,67.1)))*4538.57);}
void vertex(){world_p=(MODEL_MATRIX*vec4(VERTEX,1.)).xyz;world_n=normalize(MODEL_NORMAL_MATRIX*NORMAL);}
void fragment(){vec3 c=COLOR.rgb; vec2 uv=vec2(UV.x,1.-UV.y);
if(kind==1){float seed=floor(world_p.z/.45),fiber=sin(world_p.z*69.+1.2*sin(world_p.x*3.1+seed));vec2 seam=min(fract(vec2(world_p.x/3.1+seed*.645,world_p.z/.45)),1.-fract(vec2(world_p.x/3.1+seed*.645,world_p.z/.45)));c*=.972+.016*fiber+.025*hash21(vec2(seed,floor(world_p.x/3.1+seed*.645)));c*=.88+.12*smoothstep(.002,.013,min(seam.x*3.1,seam.y*.45));}
if(kind==2){vec2 p=uv*vec2(5.,7.5);float d=abs(abs(fract(p.x)-.5)+abs(fract(p.y)-.5)-.55);c=mix(c,vec3(.69,.75,.53),(1.-smoothstep(.030,.085,d))*.66);c*=.94+.045*sin((p.x+p.y)*61.);}
if(kind==3){vec4 art=texture(picture,UV);c=mix(c,art.rgb,art.a);c*=.986+.025*sin(uv.x*1256.)*sin(uv.y*1328.);}
if(kind==4){c*=.91+.105*smoothstep(.015,.12,abs(uv.x-.5))+.025*sin(uv.y*55.+uv.x*26.);}
if(kind==5){vec2 w=vec2(world_p.x+.37*world_p.y,world_p.y-.23*world_p.x);float q=step(.16,fract(w.x/1.26))*step(.08,fract(w.y/1.25));float area=smoothstep(-3.,-1.6,w.x)*(1.-smoothstep(1.7,2.8,w.x))*smoothstep(2.,2.8,w.y)*(1.-smoothstep(5.2,6.,w.y));c=mix(c,vec3(1.,.951,.80),.33*area*q);}
c*=mix(vec3(1.),vec3(.44,.49,.56),night*.9);
float amb=.72+.105*normalize(world_n).y-.16;
if(kind==5)amb=.965-.082; if(kind==4)amb=.88-.08; if(kind==2)amb=.84-.12;
float sun=max(0.,dot(normalize(world_n),normalize(vec3(-3.8,7.6,4.2))));float k=.16+.22*sun;
if(kind==5)k=.082+.055*sun;if(kind==4)k=.08+.22*abs(dot(normalize(world_n),normalize(vec3(-3.8,7.6,4.2))));if(kind==2)k=.12+.26*sun;
ALBEDO=clamp(c*(amb+k*shade_at(world_p,.0011)),vec3(0.),vec3(1.));}
