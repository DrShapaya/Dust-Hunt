shader_type spatial;
render_mode cull_disabled, ambient_light_disabled, specular_disabled;
uniform bool stencil = true;
uniform vec2 art_size=vec2(1.0);
uniform vec2 grid_count=vec2(1.0);
varying vec3 world_n;
varying float altitude;
varying vec4 pigment;
void vertex(){
 world_n=normalize(MODEL_NORMAL_MATRIX*NORMAL);
 altitude=(MODEL_MATRIX*vec4(VERTEX,1.)).y;
 pigment=COLOR;
 POSITION=PROJECTION_MATRIX*MODELVIEW_MATRIX*vec4(VERTEX,1.);
 if(UV.x>1.5){
   vec3 center=MODEL_MATRIX[3].xyz;
   // The stopped crystal rests with center.y == crystal radius.
   float radius=length(MODEL_MATRIX[0].xyz);
   vec2 cell=art_size/grid_count;
   vec2 ij=floor((center.xz+art_size*.5)/cell);
   vec2 corner=(ij+UV-vec2(2.,0.))*cell-art_size*.5;
   // Only the settled stencil has dense, compacted grain beds.
   bool beds=stencil && abs(center.y-radius)<0.00015;
   vec3 w=beds?vec3(corner.x,.001,corner.y):center;
   POSITION=PROJECTION_MATRIX*VIEW_MATRIX*vec4(w,1.);
   altitude=w.y;world_n=vec3(0.,1.,0.);pigment.rgb*=.92;
 }
}
void fragment(){
 vec3 n=normalize(world_n);
 float occ=mix(.84,1.02,smoothstep(0.,.135,altitude));
 ALBEDO=pigment.rgb*.715;
 EMISSION=pigment.rgb*.715*(.53+.17*max(n.y,0.))*occ+vec3(.044,.037,.040);
}
void light(){
 // Original shader's shadowed directional term, independent of engine ambient/exposure.
 vec3 n=normalize(world_n),s=normalize(vec3(-4.7,9.8,-4.2));
 float occ=mix(.84,1.02,smoothstep(0.,.135,altitude));
 float glint=pow(max(0.,dot(n,normalize(s+normalize(vec3(0.,13.,9.3))))),45.);
 DIFFUSE_LIGHT=vec3((.12+.42*max(dot(n,s),0.))*occ)*ATTENUATION;
 SPECULAR_LIGHT=vec3((stencil?.16:.33)*glint*pigment.a)*ATTENUATION;
}