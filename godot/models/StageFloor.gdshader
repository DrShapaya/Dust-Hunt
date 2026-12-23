shader_type spatial;
render_mode cull_disabled, ambient_light_disabled, specular_disabled;
uniform bool night=false;
varying vec2 world_xz;
void vertex(){world_xz=(MODEL_MATRIX*vec4(VERTEX,1.)).xz;}
void fragment(){
 vec2 p=world_xz;float row=floor(p.y/.82);
 vec2 uv=vec2(p.x/4.7+row*.38197,p.y/.82);
 vec2 seam=min(fract(uv),1.-fract(uv))*vec2(4.7,.82);
 float joint=smoothstep(.003,.018+max(.008,fwidth(p.y)),min(seam.x,seam.y));
 float seed=fract(sin(dot(floor(uv),vec2(23.14,91.77)))*6413.37);
 float fiber=sin(p.y*49.+1.6*sin(p.x*1.41+seed*9.)+.52*sin(p.x*3.1+row));
 vec3 wood=mix(vec3(.77,.625,.495),vec3(.90,.77,.625),seed*.49+.40)+fiber*.011;
 wood=mix(wood*.81,wood,joint);
 if(night)wood*=vec3(.39,.405,.44);
 ALBEDO=wood; ROUGHNESS=1.;}
void light(){DIFFUSE_LIGHT=vec3(mix(.51,1.,ATTENUATION));}
