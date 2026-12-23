extends SceneTree
# Automated isolated render/pose probe. Run --script res://models/model_probe.gd.
func _initialize():
	call_deferred("run")
func run():
	var vp:=SubViewport.new();vp.size=Vector2i(390,450);vp.own_world_3d=true;vp.render_target_update_mode=SubViewport.UPDATE_ALWAYS;root.add_child(vp)
	var room=load("res://models/HomeRoom.tscn").instantiate()
	vp.add_child(room)
	if ResourceLoader.exists("res://menu/assets/art_fox.webp"):room.set_art(load("res://menu/assets/art_fox.webp"))
	var vac=room.find_child("Vacuum",true,false)
	print("pivots=",vac.pivots.size()," paints=",vac.paint.size()," roomMeshed=",room._materials.size()," nozzle=",vac.nozzle!=null)
	assert(vac.pivots.size()==4 and vac.paint.size()>=2 and room._materials.size()==6 and vac.nozzle!=null)
	for mm in room.find_children("*","MeshInstance3D",true,false):
		if String(mm.name) in ["Wall","Room_Floor"]: print(mm.name," color=",mm.mesh.surface_get_arrays(0)[Mesh.ARRAY_COLOR][0])
	var dir:=OS.get_environment("DUSTHUNT_MODEL_QA")
	if dir.is_empty(): dir=OS.get_temp_dir().path_join("DustHuntModelQA")
	DirAccess.make_dir_recursive_absolute(dir)
	for frame in ["day","night","orbit"]:
		room.set_dark(frame=="night")
		room.set_orbit(1.2 if frame=="orbit" else 0.)
		for i in 3: await RenderingServer.frame_post_draw
		var img:=vp.get_texture().get_image();print(frame," ",img.get_size()," ",img.save_png(dir.path_join("room_"+frame+".png")))
	vp.remove_child(room);room.free()
	var stage=load("res://models/StageProps.gd").new();vp.add_child(stage)
	stage.setup(10.);stage.set_dark(false);stage.set_sockets([Vector2(-2.6,6),Vector2(0,6),Vector2(2.6,6)])
	stage.set_trays([{"x":0.,"z":6.,"color":Color.ORANGE,"alpha":.75}])
	var vehicle=load("res://models/Vacuum.tscn").instantiate();vp.add_child(vehicle)
	vehicle.set_state({"x":0.,"z":6.,"yaw":PI,"mouthX":0.,"mouthZ":4.65,"mouthY":.245,"headReach":1.5,"pitch":.67,"lift":.15,"flow":.75,"clock":1.2},Color.ORANGE)
	assert(vehicle.air.visible and absf(float(vehicle.air_mat.get_shader_parameter("strength"))-.75)<.0001)
	var cam:=Camera3D.new();vp.add_child(cam);cam.projection=Camera3D.PROJECTION_ORTHOGONAL;cam.size=10;cam.position=Vector3(0,13,9);cam.look_at(Vector3(0,0,4.2));cam.current=true
	var sun:=DirectionalLight3D.new();vp.add_child(sun);sun.rotation_degrees=Vector3(-65,-25,0);sun.shadow_enabled=true
	for i in 3:await RenderingServer.frame_post_draw
	var last:=vp.get_texture().get_image();print("stage ",last.save_png(dir.path_join("stage.png"))," directory ",dir)
	quit()
