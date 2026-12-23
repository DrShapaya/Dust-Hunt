extends SceneTree
# GPU acceptance frame of the actual integrated Game scene, with no user save changes.
func _initialize(): call_deferred("_start")
func _start():
	root.content_scale_size=Vector2i(390,844)
	var host:=SubViewport.new();host.size=Vector2i(390,844);host.own_world_3d=true;host.render_target_update_mode=SubViewport.UPDATE_ALWAYS;root.add_child(host)
	var game=load("res://gameplay/Game.tscn").instantiate()
	game.setup("flag");host.add_child(game)
	await process_frame
	if game.kernel==null:push_error("kernel unavailable");quit(2);return
	var n:=0
	while JSON.parse_string(game.kernel.summary_json()).settling and n<3200:
		game.kernel.advance_steps(12);n+=12
	game._refresh();game.set_physics_process(false)
	print("state: ",game.state.count," grain count, tick=",game.state.tick," robots=",game.robots.size())
	var dir=OS.get_temp_dir().path_join("DustHuntModelQA")
	DirAccess.make_dir_recursive_absolute(dir)
	for frame in ["day","night"]:
		game._settings({"dark":frame=="night"})
		for i in 3: await RenderingServer.frame_post_draw
		var img=host.get_texture().get_image();print("game snapshot ",frame," result=",img.save_png(dir.path_join("game_"+frame+".png")))
	quit()
