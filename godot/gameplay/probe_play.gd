extends SceneTree
# End-to-end replay, using the production level scene, native fixed-step clock,
# 3D queue selection, full MultiMesh updates, HUD and completion signal.
var game
var ticks := 0
var secs := 0
var launched := 0
var start_tick := -1
var order: Array
var id: String
var early := false
func _initialize(): call_deferred("_start")
func _start():
	var args=OS.get_cmdline_user_args()
	id=args[0] if args.size() else "flag"
	order=[2,1,0,4,3] if args.size()>1 and args[1]=="reverse" else [0,1,2,3,4]
	early = args.size()>1 and args[1]=="early"
	game=load("res://gameplay/Game.tscn").instantiate()
	game.setup(id)
	root.add_child(game)
	print("GAME READY ",game.state.size()," ",id," ",game.state.get("total",0)," slots=",game.state.get("slots",[]))
	if game.state.is_empty():quit(2)
func _physics_process(_dt):
	if not game:return false
	ticks+=1
	if start_tick<0 and (ticks>=90 if early else not game.state.settling):start_tick=ticks
	if start_tick>=0 and launched<game.state.palette.size() and ticks>=start_tick+launched*180:
		if not game.dispatch_robot(order[launched]):
			printerr("Invalid top-of-queue ",launched);quit(2);return false
		launched+=1
	if ticks%2700==0:
		print("PLAY ",ticks," ",game.state.stock," active=",game.state.active," sim=",game.state.tick)
	if game.completed:
		print("CAMPAIGN PASS ",id," seconds=",(ticks-start_tick)/90.," removed=",game.state.total," stock=",game.state.stock," free=",game.state.slots.count(null))
		quit(0)
	if ticks>60000:
		print("PLAY TIMEOUT");quit(2)
	return false
