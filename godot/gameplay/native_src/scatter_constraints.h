#pragma once
#include "scatter_exact.h"
struct DustConstraintView { float* pos; const float* grain; float* prev; const float* origin; const int32_t* active; const uint8_t* samples; const uint8_t* safe; int cols,rows,count; double width,depth,band,k,stretch,foot; bool stencil; };
static inline double sc_clearance(const DustConstraintView& a,double x,double z,double tone,double maxR){
 const double cw=a.width/a.cols,ch=a.depth/a.rows,u=x/cw+a.cols*.5,v=z/ch+a.rows*.5;
 const int cx=(int)std::floor(u),cz=(int)std::floor(v);
 if(cx<0||cx>=a.cols||cz<0||cz>=a.rows||a.samples[cz*a.cols+cx]!=tone)return 0;
 if(a.safe[cz*a.cols+cx]&&maxR<=std::min(cw,ch)*2)return maxR;
 double best=maxR*maxR;
 for(int yz=(int)std::floor(v-maxR/ch);yz<=(int)std::floor(v+maxR/ch);yz++)for(int xx=(int)std::floor(u-maxR/cw);xx<=(int)std::floor(u+maxR/cw);xx++){
  if(xx>=0&&xx<a.cols&&yz>=0&&yz<a.rows&&a.samples[yz*a.cols+xx]==tone)continue;
  const double dx=std::max(std::max(xx-u,0.0),u-xx-1)*cw,dz=std::max(std::max(yz-v,0.0),v-yz-1)*ch;
  best=std::min(best,dx*dx+dz*dz);
 }return std::sqrt(best);
}
static inline void sc_restrict(DustConstraintView& a,int id){
 const int p=id*4,g=id*3;const double tone=a.grain[g+1],rad=a.grain[g],reach=rad*a.foot+.000002;
 auto fits=[&](double x,double z){return sc_clearance(a,x,z,tone,reach)>=reach;};
 if(fits(a.pos[p],a.pos[p+2]))return;
 double ax=a.prev[g],az=a.prev[g+2],bx=a.pos[p],bz=a.pos[p+2];
 if(!fits(ax,az)){ax=a.origin[id*2];az=a.origin[id*2+1];}
 for(int i=0;i<6;i++){const double x=float((ax+bx)/2),z=float((az+bz)/2);if(fits(x,z)){ax=x;az=z;}else{bx=x;bz=z;}}
 a.pos[p]=a.prev[g]=float(ax);a.pos[p+2]=a.prev[g+2]=float(az);
}
static inline void sc_clamp(DustConstraintView& a,int id){
 const int p=id*4,g=id*3;const double r=double(a.grain[g])*a.foot+.00002,band=a.grain[g+1];
 a.pos[p]=float(std::max(-a.width*.5+r,std::min(a.width*.5-r,double(a.pos[p]))));
 const double lo=a.band*(band-1.5),hi=lo+a.band;
 a.pos[p+2]=float(std::max(lo+r,std::min(hi-r,double(a.pos[p+2]))));
}
static inline void sc_constraints(DustConstraintView a){
 for(int i=0;i<a.count;i++){const int id=a.active[i],h=id*4+1;a.pos[h]=std::max(a.grain[id*3],a.pos[h]);if(a.stencil)sc_restrict(a,id);else sc_clamp(a,id);}
}
static inline void sc_integrate(float* pos,const float* grain,float* prev,const int32_t* active,int count,double gravityStep){
 for(int i=0;i<count;i++){const int id=active[i],p=id*4,g=id*3;const double x=pos[p],y=pos[p+1],z=pos[p+2],r=grain[g],d=y<=r+.001?.66:.94;
  const double vx=std::max(-.013,std::min(.013,(x-double(prev[g]))*d)),vz=std::max(-.013,std::min(.013,(z-double(prev[g+2]))*d));
  pos[p]=float(x+vx);pos[p+1]=float(std::max(r,y+(y-double(prev[g+1]))*.94-gravityStep));pos[p+2]=float(z+vz);
  prev[g]=float(x);prev[g+1]=float(y);prev[g+2]=float(z);
 }
}