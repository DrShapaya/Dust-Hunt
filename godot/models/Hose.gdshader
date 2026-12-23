shader_type spatial;
render_mode cull_disabled,unshaded;
#include "res://models/ActorLight.gdshaderinc"
uniform vec3 a;
uniform vec3 b;
uniform vec3 c;
uniform vec3 d;
uniform vec3 e;
uniform vec3 f;
uniform vec3 g;
uniform float cable_length=1.6;
uniform vec3 left_side=vec3(1.,0.,0.);
vec3 curve(vec3 i,vec3 j,vec3 k,vec3 l,float t){float u=1.-t;return u*u*u*i+3.*u*u*t*j+3.*u*t*t*k+t*t*t*l;}
vec3 direction(vec3 i,vec3 j,vec3 k,vec3 l,float t){float u=1.-t;return normalize((j-i)*u*u+(k-j)*2.*u*t+(l-k)*t*t);}
void vertex(){
 float t=UV.y,s=t<.5?t*2.:t*2.-1.;
 vec3 p=t<.5?curve(a,b,c,d,s):curve(d,e,f,g,s);
 vec3 dir=t<.5?direction(a,b,c,d,s):direction(d,e,f,g,s);
 vec3 binormal=normalize(cross(dir,left_side)+vec3(1e-6));
 vec3 side=cross(binormal,dir); vec3 radial=side*VERTEX.x+binormal*VERTEX.z;
 float phase=t*28.*6.2831853, pulse=max(.00001,.5-.5*cos(phase));
 float radius=.45*(.142+.039*pow(pulse,.63)-.011*t);
 float slope=.45*(.039*.63*pow(pulse,-.37)*.5*sin(phase)*28.*6.2831853-.011)/max(cable_length,.01);
 VERTEX=p+radial*radius; NORMAL=normalize(radial-dir*slope); world_p=(MODEL_MATRIX*vec4(VERTEX,1.)).xyz;world_n=normalize(MODEL_NORMAL_MATRIX*NORMAL);
}
void fragment(){ALBEDO=actor_color(normalize(world_n),world_p);}
