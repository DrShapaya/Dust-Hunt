#include "scatter_constraints.h"
template<class T> T* sc_data(const v8::FunctionCallbackInfo<v8::Value>& a,int i,size_t* n=nullptr){
 if(!a[i]->IsArrayBufferView())return nullptr;
 auto v=a[i].As<v8::ArrayBufferView>();auto b=v->Buffer()->GetBackingStore();
 if(n)*n=v->ByteLength()/sizeof(T);
 return reinterpret_cast<T*>(static_cast<unsigned char*>(b->Data())+v->ByteOffset());
}
static int sc_int(const v8::FunctionCallbackInfo<v8::Value>& a,int i){return a[i].As<v8::Int32>()->Value();}
static double sc_num(const v8::FunctionCallbackInfo<v8::Value>& a,int i){return a[i].As<v8::Number>()->Value();}
static void sc_v8_pass(const v8::FunctionCallbackInfo<v8::Value>& a){
 if(a.Length()!=10)return;size_t len=0;DustScatterView v{};
 v.pos=sc_data<float>(a,0);v.grain=sc_data<float>(a,1);v.active=sc_data<int32_t>(a,2);v.next=sc_data<int32_t>(a,3);v.moving=sc_data<int32_t>(a,4,&len);v.grid_size=int(len);v.rest=sc_data<int32_t>(a,5);
 v.active_count=sc_int(a,6);v.cols=sc_int(a,7);v.scale=sc_num(a,8);v.inverse=sc_num(a,9);
 if(v.pos&&v.grain&&v.active&&v.next&&v.moving&&v.rest&&v.cols>0)sc_pass(v);
}
static void sc_v8_constraint(const v8::FunctionCallbackInfo<v8::Value>& a){
 if(a.Length()!=16)return;DustConstraintView v{};
 v.pos=sc_data<float>(a,0);v.grain=sc_data<float>(a,1);v.prev=sc_data<float>(a,2);v.active=sc_data<int32_t>(a,3);v.origin=sc_data<float>(a,4);v.samples=sc_data<uint8_t>(a,5);v.safe=sc_data<uint8_t>(a,6);
 v.count=sc_int(a,7);v.cols=sc_int(a,8);v.rows=sc_int(a,9);v.width=sc_num(a,10);v.depth=sc_num(a,11);v.band=sc_num(a,12);v.k=sc_num(a,13);v.stretch=sc_num(a,14);v.foot=sc_num(a,15);v.stencil=v.cols>0;
 if(v.pos&&v.grain&&v.prev&&v.active&&(!v.stencil||(v.origin&&v.samples&&v.safe)))sc_constraints(v);
}
static void sc_v8_integrate(const v8::FunctionCallbackInfo<v8::Value>& a){
 if(a.Length()!=6)return;auto p=sc_data<float>(a,0),g=sc_data<float>(a,1),pr=sc_data<float>(a,2);auto ids=sc_data<int32_t>(a,3);
 if(p&&g&&pr&&ids)sc_integrate(p,g,pr,ids,sc_int(a,4),sc_num(a,5));
}