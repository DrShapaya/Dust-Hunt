#pragma once
#if defined(__clang__)
#pragma clang fp contract(off)
#pragma clang fp reassociate(off)
#endif
#include <cstdint>
#include <cmath>
#include <algorithm>
struct DustScatterView {
 float* pos; const float* grain; const int32_t* active; int32_t* next;
 int32_t* moving; const int32_t* rest; int active_count, grid_size, cols;
 double scale, inverse;
};
static inline int sc_cell(const DustScatterView& a,int p){
 return (int)std::floor((double(a.pos[p])+10*a.scale)*a.inverse)+a.cols*(int)std::floor((double(a.pos[p+2])+7*a.scale)*a.inverse);
}
template<bool Resting> static inline void sc_contacts(DustScatterView& a,int id,int other){
 const int p=id*4;const double r=a.grain[id*3];
 for(;other!=-1;other=a.next[other]){
  if(!Resting && other>=id)continue;
  const int q=other*4;
  const double sep=r+double(a.grain[other*3]),dy=double(a.pos[p+1])-double(a.pos[q+1]);
  if(std::abs(dy)>=sep)continue;
  const double dx=double(a.pos[p])-double(a.pos[q]),dz=double(a.pos[p+2])-double(a.pos[q+2]);
  const double d2=dx*dx+dy*dy+dz*dz;
  if(d2>=sep*sep||d2<1e-12)continue;
  const double d=std::sqrt(d2),c=(sep-d)/d*(Resting?0.92:0.46),x=dx*c,y=dy*c,z=dz*c;
  a.pos[p]=float(double(a.pos[p])+x);a.pos[p+1]=float(double(a.pos[p+1])+y);a.pos[p+2]=float(double(a.pos[p+2])+z);
  if(!Resting){a.pos[q]=float(double(a.pos[q])-x);a.pos[q+1]=float(double(a.pos[q+1])-y);a.pos[q+2]=float(double(a.pos[q+2])-z);}
 }
}
static inline void sc_pass(DustScatterView a){
 std::fill(a.moving,a.moving+a.grid_size,-1);
 for(int i=0;i<a.active_count;i++){const int id=a.active[i],c=sc_cell(a,id*4);if(c>=0&&c<a.grid_size){a.next[id]=a.moving[c];a.moving[c]=id;}else a.next[id]=0;}
 for(int i=0;i<a.active_count;i++){const int id=a.active[i],center=sc_cell(a,id*4);
  for(int dz=-a.cols;dz<=a.cols;dz+=a.cols)for(int dx=-1;dx<=1;dx++){
   const int c=center+dx+dz;if(c<0||c>=a.grid_size)continue;
   sc_contacts<false>(a,id,a.moving[c]);sc_contacts<true>(a,id,a.rest[c]);
  }
 }
}