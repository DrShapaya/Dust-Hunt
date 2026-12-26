extends SceneTree
# Run only against an isolated user data dir. Never seed the player's real save.
var failures:Array[String]=[]
var checks:=0
var main:Node
const Store=preload("res://menu/menu_store.gd")
const Old=preload("res://menu/capacity_trials.gd")
func check(v:bool,n:String)->void:
	checks+=1
	if not v:
		failures.append(n)
		push_error("CAMPAIGN QA: "+n)
func _initialize()->void:
	call_deferred("_test")
func frames()->void:
	for i in 5:await process_frame
func _test()->void:
	if not OS.get_user_data_dir().contains("R11_capacity_qa"):
		push_error("Refusing to run in non-QA save directory");quit(2);return
	var old:=ConfigFile.new()
	old.set_value("completed","fox",true)
	old.set_value("history","sentinel","keep")
	check(old.save(Old.SAVE)==OK,"fixture badge")
	var hash_before:=FileAccess.get_sha256(Old.SAVE)
	Store.save("completed",["retired-fixture","fox"])
	Store.save("lastLevel","fox")
	Store.save("unrelated-fixture","keep")
	main=load("res://Main.tscn").instantiate()
	root.add_child(main)
	await frames()
	var home:Node=main.current
	var workshop:Button=home.find_child("Workshop",true,false)
	workshop.pressed.emit()
	check(not home.has_signal("start_trial"),"no alternate capacity launcher")
	var old_badge_visible:=false
	for label in home.find_children("*","Label",true,false):
		if label.text.contains("Пройденные испытания") and label.text.contains("Лиса"):old_badge_visible=true
	check(old_badge_visible,"old badge still readable")
	home.dismiss()
	await frames()
	home.find_child("Play",true,false).pressed.emit()
	await frames()
	var game:Node=main.current
	check(game.level_id=="wolf" and bool(game.state.stage.capacityMode),"Play resumes normal next campaign level with capacities")
	check(game.state.poses.size()>=18 and game.state.poses.size()%3==0,"deep rack, equal columns")
	check(game.state.slots.size()==5 and game.state.slots.count(null)==5,"exactly five empty active slots")
	check(game.capacity_overlay.active and game.capacity_overlay.visible,"actual HUD active")
	check(game.hud.level_id=="wolf","ordinary level HUD")
	for s in [Vector2i(320,568),Vector2i(390,844),Vector2i(1080,2400)]:
		root.size=s
		await frames()
		game._frame_camera()
		var visible_ready:=0
		for p in game.state.poses:
			if p.phase=="queue" and int(p.rank)==0 and game._queue_in_frame(p):visible_ready+=1
		check(visible_ready==3,"three front choices on "+str(s))
		check(game.camera.size>0 and game.hud.size.x>0,"layout exists "+str(s))
	var p0:Dictionary=game.state.poses[0]
	var touch:=InputEventScreenTouch.new()
	touch.device=2;touch.index=0;touch.position=game.camera.unproject_position(Vector3(p0.x,.25,p0.z));touch.pressed=true
	game._unhandled_input(touch)
	var drag:=InputEventScreenDrag.new()
	drag.device=2;drag.index=0;drag.position=touch.position-Vector2(0,160)
	game._unhandled_input(drag)
	check(game.queue_peek>.05 and game.peek_dragging,"swipe reveals real distant ranks")
	check(game.state.slots.count(null)==5,"swipe never dispatches or mutates stock")
	touch.pressed=false;touch.position=drag.position
	game._unhandled_input(touch)
	check(game.peek_pointer==-99,"release restores board control")
	for i in 90:game._physics_process(1./90.)
	check(game.queue_peek<.01,"peek returns to original framing")
	game.kernel.advance_steps(1000)
	game._refresh()
	var p:Dictionary=game.state.poses[0]
	touch.position=game.camera.unproject_position(Vector3(p.x,.25,p.z));touch.pressed=true
	game._unhandled_input(touch);touch.pressed=false;game._unhandled_input(touch)
	check(game.state.slots.count(null)==4,"ordinary tap dispatches a front tank")
	check(Store.read("completed",[])==["retired-fixture","fox"] and Store.read("unrelated-fixture","")=="keep","existing progression and unknown fields preserved")
	check(Old.completed("fox") and FileAccess.get_sha256(Old.SAVE)==hash_before,"legacy badge file byte-identical")
	# Explicitly unlocked test fixture, after validating original v0.2.3 save.
	# Click the same catalogue buttons and scenes as a player; no synthetic win.
	Store.save("completed",Store.IDS.duplicate())
	game.exit_to_home.emit()
	await frames()
	for key in Store.IDS:
		var id:String=key
		var h:Node=main.current
		h.find_child("Sand",true,false).pressed.emit()
		h.find_child("Category_%d"%Store.group_index(id),true,false).pressed.emit()
		var tile=h.body.find_child(id,true,false)
		if tile==null:
			check(false,"missing catalog tile "+id)
			break
		tile.pressed.emit()
		await frames()
		var g:Node=main.current
		var levels_ok:bool=g.level_id==id and bool(g.state.stage.capacityMode) and g.state.poses.size()>=18 and g.state.slots.size()==5
		check(levels_ok,"catalog -> limited "+id)
		g.exit_to_home.emit()
		await frames()
	print("R11 CAMPAIGN FLOW ",JSON.stringify({"checks":checks,"failures":failures}))
	quit(0 if failures.is_empty() else 3)
