extends SceneTree
# Offline native 3D album capture. Game.tscn supplies the real physics-driven crystal MultiMesh,
# its material and original directional shadow. No source artwork is drawn as a texture.
func _initialize():call_deferred("go")
func go():
 var path:=OS.get_environment("DUSTHUNT_ALBUM_DIR")
 if path.is_empty():push_error("DUSTHUNT_ALBUM_DIR is required");quit(2);return
 var absolute=path.path_join("menu/assets/sand_album")
 DirAccess.make_dir_recursive_absolute(absolute)
 DisplayServer.window_set_vsync_mode(DisplayServer.VSYNC_DISABLED)
 RenderingServer.directional_shadow_atlas_set_size(4096,true)
 var vp:=SubViewport.new();vp.size=Vector2i(768,768);vp.own_world_3d=true;vp.transparent_bg=true;vp.msaa_3d=Viewport.MSAA_4X;vp.render_target_update_mode=SubViewport.UPDATE_DISABLED;root.add_child(vp)
 var store=load("res://menu/menu_store.gd")
 var ids:Array=store.IDS.duplicate();var selected:=OS.get_environment("DUSTHUNT_ALBUM_IDS")
 if not selected.is_empty():ids=Array(selected.split(","))
 var report=[]
 for id in ids:
  var g=load("res://gameplay/Game.tscn").instantiate();g.setup(id);vp.add_child(g);g.set_physics_process(false)
  if g.level_id!=id or not g.state.has("stage"):push_error("Bad scene "+id);quit(2);return
  var steps=0
  while JSON.parse_string(g.kernel.summary_json()).settling and steps<12000:
   g.kernel.advance_steps(12);steps+=12
  if JSON.parse_string(g.kernel.summary_json()).settling:push_error("Did not settle: "+id);quit(3);return
  g._refresh()
  var b:PackedFloat32Array=g.mm.buffer;var count=int(g.state.count);var xmin=INF;var xmax=-INF;var zmin=INF;var zmax=-INF;var alive=0
  for i in count:
   var j=i*16
   if b[j+7]<-1:continue
   xmin=minf(xmin,b[j+3]);xmax=maxf(xmax,b[j+3]);zmin=minf(zmin,b[j+11]);zmax=maxf(zmax,b[j+11]);alive+=1
  if alive<100:push_error("Empty geometry "+id);quit(3);return
  g.props.hide();g.hud.hide();g.cursor.hide()
  for r in g.robots.values():r.hide()
  g.camera.position=Vector3((xmin+xmax)*.5,35.,(zmin+zmax)*.5);g.camera.look_at(Vector3(g.camera.position.x,0,g.camera.position.z),Vector3.FORWARD)
  g.camera.size=maxf(xmax-xmin,zmax-zmin)*1.055+.12;g.camera.current=true
  vp.render_target_update_mode=SubViewport.UPDATE_ONCE;await RenderingServer.frame_post_draw
  vp.render_target_update_mode=SubViewport.UPDATE_ONCE;await RenderingServer.frame_post_draw
  var im=vp.get_texture().get_image();var used=im.get_used_rect()
  if used.size.x<60 or used.size.y<60 or used.position.x<1 or used.position.y<1:push_error("Bad crop "+id+str(used));quit(4);return
  var dest=absolute.path_join(id+".webp")
  if im.save_webp(dest,false,1.)!=OK:push_error("Cannot write "+dest);quit(5);return
  report.append({"id":id,"grains":alive,"palette_size":g.state.palette.size(),"tick":g.state.tick,"settle_steps":steps,"bounds":str(used),"shader":g.grains.material_override.shader.resource_path})
  print("ALBUM_RENDER ",JSON.stringify(report.back()))
  vp.remove_child(g);g.free();await process_frame
 var f=FileAccess.open(path.path_join("capture-log.json"),FileAccess.WRITE);f.store_string(JSON.stringify(report,"  "));f.close();quit()
