shader_type spatial;
render_mode unshaded,cull_disabled,depth_draw_never,shadows_disabled;
uniform vec3 nozzle=vec3(0.,.24,0.);
uniform vec2 direction=vec2(0.,1.);
uniform float pitch=1.;
uniform float clock=0.;
uniform float strength=0.;
varying float opacity;
varying float rim;
void vertex(){
 float lane=VERTEX.x,side=VERTEX.y,t=UV.y;
 float seed=fract(sin(lane*103.13+19.)*43758.5453);
 float lane_x=fract(lane*.618)*2.-1.;
 float head=fract(clock*(1.45+seed*.85)+lane*.713);
 float progress=clamp(head-(1.-t)*(.17+seed*.17),0.,1.);
 float gap=1.-progress,ground=.017+seed*.059;
 float dist=(nozzle.y-ground)/max(.001,tan(pitch))*gap+(seed-.33)*.59*gap*gap;
 float x=lane_x*mix(.52,.14,progress)+sin(progress*5.2+seed*8.)*.062*(1.-progress);
 float y=mix(ground,nozzle.y,progress)+sin(progress*3.14)*seed*.038;
 float w=(.009+seed*.008)*sin(t*3.1416);vec2 across=vec2(direction.y,-direction.x);
 vec2 p=nozzle.xz+across*(x+w*side)+direction*dist;VERTEX=vec3(p.x,y+w*side*.42,p.y);
 opacity=sin(3.1416*t)*smoothstep(.04,.28,progress)*(1.-smoothstep(.86,1.,progress))*(.26+seed*.30)*strength;
 rim=side;
}
void fragment(){ALBEDO=vec3(.49,.70,.79);ALPHA=opacity*(1.-abs(rim)*.72);}
