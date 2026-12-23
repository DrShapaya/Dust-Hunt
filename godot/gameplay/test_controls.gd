extends SceneTree
# Do not exercise user's save file: this runner never finishes a level.
var game
var elapsed := 0
var old_tick := 0
var at_one := 0
var at_three := 0
var failed := false
func must(v:bool,msg:String)->void:
	if not v:
		failed=true
		printerr("FAIL: ",msg)
func _initialize():
	call_deferred("_start")
func _start():
	game = load("res://gameplay/Game.tscn").instantiate()
	game.setup("flag")
	root.add_child(game)
	must(game.state.poses.size()==9,"opening 3x3")
	must(not game.dispatch_robot(3),"cannot select second row")
	must(game.state.slots.count(null)==5,"five free slots")
	for id in [0,1,2,3,4]:
		must(game.dispatch_robot(id),"valid top selection")
	must(not game.dispatch_robot(5),"sixth slot forbidden")
	game.hud.set_paused(true)
	old_tick=JSON.parse_string(game.kernel.summary_json()).tick
func _physics_process(_dt):
	if not game:return false
	elapsed+=1
	var tick=int(JSON.parse_string(game.kernel.summary_json()).tick)
	match elapsed:
		50:
			must(tick==old_tick,"time did not stop in pause")
			game.hud.set_paused(false);old_tick=tick
		95:
			at_one=tick-old_tick;old_tick=tick
			game.hud.toggle_speed()
		140:
			at_three=tick-old_tick
			must(at_one==45 and at_three==135,"x3 ratio: %s vs %s"%[at_one,at_three])
			must(not game.completed,"false early completion")
			var closed=[false]
			game.exit_to_home.connect(func():closed[0]=true)
			game.hud.exit_requested.emit()
			must(closed[0],"exit signal")
			if not failed:print("CONTROL PASS: 3x3, five leases, legality, pause, ",at_three,"/",at_one," speed, exit, no premature victory")
			quit(1 if failed else 0)
	return false
