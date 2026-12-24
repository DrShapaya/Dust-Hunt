// Locally built native CPU adapter. This is not a general scripting service: the
// only program ever compiled is the fixed Dust Hunt simulation embedded at build.
#include <godot_cpp/godot.hpp>
#include <godot_cpp/core/class_db.hpp>
#include <godot_cpp/classes/ref_counted.hpp>
#include <godot_cpp/variant/utility_functions.hpp>
#include <godot_cpp/variant/packed_byte_array.hpp>
#include <v8.h>
#include <libplatform/libplatform.h>
#include <mutex>
#include <memory>
#include <cstring>
#include <algorithm>
#include <cstdint>
#include "scatter_bridge.h"
using namespace godot;
namespace {
const char kProgram[] =
#include "kernel_source.inc"
;
std::once_flag g_once;
std::unique_ptr<v8::Platform> g_platform;
void init_engine(){
 std::call_once(g_once,[]{
   g_platform=v8::platform::NewDefaultPlatform(2);
   v8::V8::InitializePlatform(g_platform.get());
   v8::V8::Initialize();
 });
}
class DustNativeKernel : public RefCounted {
 GDCLASS(DustNativeKernel, RefCounted)
 v8::Isolate *vm=nullptr;
 std::unique_ptr<v8::ArrayBuffer::Allocator> allocator;
 v8::Global<v8::Context> context;
 v8::Global<v8::Object> sim;
 static v8::Local<v8::String> str(v8::Isolate*i,const char*s){return v8::String::NewFromUtf8(i,s).ToLocalChecked();}
 void fail(v8::TryCatch &tc,const char *label){
   v8::String::Utf8Value e(vm,tc.Exception());
   UtilityFunctions::push_error(String("Dust native CPU: ")+label+" / "+String::utf8(*e?*e:"empty result"));
 }
 template <typename F> void call(const char *method,F fn){
   if(!vm||sim.IsEmpty())return;
   v8::Isolate::Scope iso(vm);v8::HandleScope hs(vm);auto c=context.Get(vm);v8::Context::Scope cs(c);v8::TryCatch tc(vm);
   auto o=sim.Get(vm);v8::Local<v8::Value> f;
   if(!o->Get(c,str(vm,method)).ToLocal(&f)||!f->IsFunction()){fail(tc,method);return;}
   fn(c,o,f.As<v8::Function>(),tc);
 }
 void close(){
  if(!vm)return;
  sim.Reset();context.Reset();vm->Dispose();vm=nullptr;allocator.reset();
 }
 public:
 ~DustNativeKernel(){close();}
 void init_level(const String &id){
   close();init_engine();allocator.reset(v8::ArrayBuffer::Allocator::NewDefaultAllocator());v8::Isolate::CreateParams params;
   params.array_buffer_allocator=allocator.get();vm=v8::Isolate::New(params);
   v8::Isolate::Scope iso(vm);v8::HandleScope hs(vm);auto c=v8::Context::New(vm);v8::Context::Scope cs(c);v8::TryCatch tc(vm);
   context.Reset(vm,c);
   auto inject=[&](const char* n, v8::FunctionCallback f){auto fn=v8::Function::New(c,f).ToLocalChecked();c->Global()->Set(c,str(vm,n),fn).Check();};
   inject("__dustScatterPass",sc_v8_pass);inject("__dustScatterConstraint",sc_v8_constraint);inject("__dustScatterIntegrate",sc_v8_integrate);
   auto source=v8::String::NewFromUtf8(vm,kProgram,v8::NewStringType::kNormal,sizeof(kProgram)-1).ToLocalChecked();
   v8::Local<v8::Script> script;v8::Local<v8::Value> ctor;
   if(!v8::Script::Compile(c,source).ToLocal(&script)||!script->Run(c).ToLocal(&ctor)||!ctor->IsFunction()){fail(tc,"init");return;}
   v8::Local<v8::Object> o;
   if(!ctor.As<v8::Function>()->NewInstance(c).ToLocal(&o)){fail(tc,"create");return;}
   sim.Reset(vm,o);
   call("init_level",[&](auto c,auto obj,auto f,auto &caught){
     auto utf=id.utf8();v8::Local<v8::Value> args[]={v8::String::NewFromUtf8(vm,utf.get_data(),v8::NewStringType::kNormal,utf.length()).ToLocalChecked()};v8::Local<v8::Value> result;
     if(!f->Call(c,obj,1,args).ToLocal(&result))fail(caught,"level");
   });
 }
 void advance_steps(int32_t n){
   call("advance_steps",[&](auto c,auto o,auto f,auto &tc){v8::Local<v8::Value> args[]={v8::Integer::New(vm,std::clamp(n,0,1800))};v8::Local<v8::Value> result;if(!f->Call(c,o,1,args).ToLocal(&result))fail(tc,"step");});
 }
 bool dispatch_robot(int32_t id){
   bool out=false;call("dispatch_robot",[&](auto c,auto o,auto f,auto &tc){v8::Local<v8::Value> args[]={v8::Integer::New(vm,id)};v8::Local<v8::Value> result;if(f->Call(c,o,1,args).ToLocal(&result))out=result->BooleanValue(vm);else fail(tc,"select");});return out;
 }
 void set_cursor(double x,double z,bool on,bool paint){
   call("set_cursor",[&](auto c,auto o,auto f,auto &tc){v8::Local<v8::Value> args[]={v8::Number::New(vm,x),v8::Number::New(vm,z),v8::Boolean::New(vm,on),v8::Boolean::New(vm,paint)};v8::Local<v8::Value> r;if(!f->Call(c,o,4,args).ToLocal(&r))fail(tc,"cursor");});
 }
 String fetch(const char*name){
   String out;call(name,[&](auto c,auto o,auto f,auto &tc){v8::Local<v8::Value> r;if(!f->Call(c,o,0,nullptr).ToLocal(&r)){fail(tc,name);return;}v8::String::Utf8Value v(vm,r);if(*v)out=String::utf8(*v,v.length());});return out;
 }
 String snapshot_json(){return fetch("snapshot_json");}
 String summary_json(){return fetch("summary_json");}
 PackedByteArray transforms_bytes(){
   PackedByteArray out;call("transforms_bytes",[&](auto c,auto o,auto f,auto &tc){v8::Local<v8::Value> r;if(!f->Call(c,o,0,nullptr).ToLocal(&r)||!r->IsArrayBuffer()){fail(tc,"buffer");return;}auto buf=r.As<v8::ArrayBuffer>();const auto n=buf->ByteLength();if(out.resize(n)==OK&&n)std::memcpy(out.ptrw(),buf->Data(),n);});return out;
 }
 protected:static void _bind_methods(){
   ClassDB::bind_method(D_METHOD("init_level","id"),&DustNativeKernel::init_level);
   ClassDB::bind_method(D_METHOD("advance_steps","ticks"),&DustNativeKernel::advance_steps);
   ClassDB::bind_method(D_METHOD("dispatch_robot","id"),&DustNativeKernel::dispatch_robot);
   ClassDB::bind_method(D_METHOD("snapshot_json"),&DustNativeKernel::snapshot_json);
   ClassDB::bind_method(D_METHOD("summary_json"),&DustNativeKernel::summary_json);
   ClassDB::bind_method(D_METHOD("transforms_bytes"),&DustNativeKernel::transforms_bytes);
   ClassDB::bind_method(D_METHOD("set_cursor","x","z","on","paint"),&DustNativeKernel::set_cursor);
 }
};
void initialize(ModuleInitializationLevel l){if(l==MODULE_INITIALIZATION_LEVEL_SCENE){GDREGISTER_CLASS(DustNativeKernel);}}
void terminate(ModuleInitializationLevel){}
}
extern "C" GDExtensionBool GDE_EXPORT jsb_gdextension_init(GDExtensionInterfaceGetProcAddress p,GDExtensionClassLibraryPtr lib,GDExtensionInitialization *init){
 GDExtensionBinding::InitObject io(p,lib,init);io.register_initializer(initialize);io.register_terminator(terminate);io.set_minimum_library_initialization_level(MODULE_INITIALIZATION_LEVEL_SCENE);return io.init();
}
