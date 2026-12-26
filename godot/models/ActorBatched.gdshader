shader_type spatial;
render_mode unshaded;
#include "res://models/baked_shadow.gdshaderinc"
uniform vec3 enamel_pigment=vec3(.01);
uniform vec3 signal_pigment=vec3(.01);
varying flat vec4 material_finish;
varying flat vec2 material_spec;
uniform float dark_level=0.;
uniform bool workshop_mode=false;
uniform vec3 eye_dir=vec3(0.,.813,.582);
uniform vec3 sun_dir=vec3(-.406,.845,-.362);
varying vec3 world_p;
varying vec3 world_n;
vec3 actor_color(vec3 n,vec3 pos){
 vec3 pigment=material_spec.y>1.5?signal_pigment:(material_spec.y>.5?enamel_pigment:material_finish.rgb);
 float rough=material_finish.a,metal=material_spec.x;
 vec3 sunlight=normalize(sun_dir),eye=normalize(eye_dir);
 float sh=workshop_mode?shade_at(pos,.00055):1.;
 float direct=max(0.,dot(n,sunlight));
 float sky=.30+.26*clamp(.5+n.y*.5,0.,1.);
 float shine=pow(max(0.,dot(n,normalize(sunlight+eye))),mix(92.,6.,rough));
 float rim=pow(1.-max(0.,dot(n,eye)),3.);
 vec3 reflected=mix(vec3(.24),pigment+.12,metal);
 vec3 rgb=pigment*(sky*mix(1.,.25,dark_level)+direct*sh*mix(.70,.18,dark_level))*mix(vec3(1.),vec3(.89,.96,1.08),dark_level);
 rgb+=reflected*(shine*sh*mix(.61,.12,dark_level)+rim*mix(.075,.023,dark_level));
 return pow(clamp(rgb,vec3(0.),vec3(1.)),vec3(1./2.2));
}

void vertex(){
 material_finish=CUSTOM0; material_spec=CUSTOM1.xy;
 world_p=(MODEL_MATRIX*vec4(VERTEX,1.)).xyz;
 world_n=normalize(MODEL_NORMAL_MATRIX*NORMAL);
}
void fragment(){ALBEDO=actor_color(normalize(world_n),world_p);}
