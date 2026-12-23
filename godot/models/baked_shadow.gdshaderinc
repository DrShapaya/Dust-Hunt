uniform sampler2D baked_depth:filter_nearest,repeat_disable;
float stored_depth(vec2 uv){vec2 b=texture(baked_depth,uv).rg;return (b.r*65280.+b.g*255.)/65535.;}
float shade_at(vec3 world,float bias){
 vec3 lz=normalize(vec3(-4.,7.,4.5)),lx=normalize(cross(vec3(0.,1.,0.),lz)),ly=cross(lz,lx);
 vec3 d=world-vec3(0.,1.,0.);
 vec3 p=.5+.5*vec3(dot(lx,d)/5.5,dot(ly,d)/6.,-dot(lz,d)/16.);
 if(any(lessThan(p,vec3(0.)))||any(greaterThan(p,vec3(1.))))return 1.;
 float res=float(textureSize(baked_depth,0).x),s=0.;p.z-=bias;
 for(int y=-1;y<2;y++){for(int x=-1;x<2;x++){
  vec2 tex=p.xy*res+vec2(float(x),float(y))*1.35-.5,off=fract(tex),ij=(floor(tex)+.5)/res;
  float a=step(p.z,stored_depth(ij)),b=step(p.z,stored_depth(ij+vec2(1./res,0.))),c=step(p.z,stored_depth(ij+vec2(0.,1./res))),d1=step(p.z,stored_depth(ij+vec2(1./res)));
  s+=mix(mix(a,b,off.x),mix(c,d1,off.x),off.y);
 }}return s/9.;
}
