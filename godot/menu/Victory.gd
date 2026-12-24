extends "res://menu/ui.gd"

signal next_requested(id:String)
signal replay_requested(id:String)
signal home_requested

var level_id:String="fox"
var grains:int=0
var simulation_ticks:int=0
var chrome:Control
var picture_card:Control
var picture_art:TextureRect
var stars:Array[Label]=[]
var entered:=false
var navigating:=false

func setup(id:String, count:int, ticks:int) -> void:
	level_id=id
	grains=maxi(0,count)
	simulation_ticks=maxi(0,ticks)

func _ready() -> void:
	palette()
	process_mode=Node.PROCESS_MODE_ALWAYS
	chrome=Control.new()
	add_child(chrome)
	chrome.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	resized.connect(draw_screen)
	draw_screen()
	if is_instance_valid(picture_card):animate_reveal()

func draw_screen() -> void:
	if not is_instance_valid(chrome) or size.y<10:return
	for n in chrome.get_children():
		chrome.remove_child(n)
		n.queue_free()
	stars.clear()
	var background:=ColorRect.new()
	background.color=Color("#312f28") if theme_dark else Color("#f6ebd6")
	chrome.add_child(background)
	background.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	var w:=minf(size.x-32.,430.)
	var h:=minf(size.y-28.,800.)
	var x:=(size.x-w)*.5
	var y:=(size.y-h)*.5
	var card:=panel(chrome,paper,28)
	place(card,x,y,w,h)
	var all_done:=Store.active_completed().size()==Store.IDS.size()
	var top:=label(card,"ПЕСОЧНАЯ КОЛЛЕКЦИЯ",12,muted,true)
	rect(top,.06,.025,.94,.06)
	var complete:=panel(card,Color("#226f64"),20)
	place(complete,w*.5-20,h*.073,40,40)
	rect(picture(complete,"icon_check.svg"),.19,.19,.81,.81)
	rect(label(card,"Все картины собраны!" if all_done else "Картина собрана!",roundi(minf(w*.075,29)),ink,true),.05,.14,.95,.20)
	rect(label(card,"Уровень %d · %s"%[Store.IDS.find(level_id)+1,Store.title(level_id)],15,muted,true),.04,.205,.96,.25)
	picture_card=panel(card,Color("#534b3a") if theme_dark else Color("#ead9b9"),20,muted.darkened(.08),1)
	rect(picture_card,.07,.27,.93,.64)
	var frame:=panel(picture_card,Color("#766550") if theme_dark else Color("#f4e3bf"),14)
	rect(frame,.035,.035,.965,.965)
	var path:=Store.album_art(level_id)
	if ResourceLoader.exists(path):
		picture_art=picture(frame,path)
		rect(picture_art,.04,.025,.96,.975)
	else:
		picture_art=null
	for pos:Vector2 in [Vector2(.14,.20),Vector2(.83,.12),Vector2(.89,.73),Vector2(.11,.79),Vector2(.72,.88)]:
		var star:=label(picture_card,"✦",26,Color("#f9ce79"),true)
		rect(star,pos.x-.04,pos.y-.04,pos.x+.04,pos.y+.04)
		stars.append(star)
		star.modulate.a=0. if not entered else .9
	var stats:=HBoxContainer.new()
	card.add_child(stats)
	rect(stats,.07,.655,.93,.77)
	stats.add_theme_constant_override("separation",8)
	for entry:Array in [[str(grains),"Песчинок собрано"],[format_time(simulation_ticks),"Время симуляции"]]:
		var tile:=panel(stats,soft,13)
		tile.size_flags_horizontal=SIZE_EXPAND_FILL
		rect(label(tile,entry[0],22,ink,true),.02,.08,.98,.59)
		rect(label(tile,entry[1],11,muted,true),.02,.59,.98,.94)
	var next_btn:=btn(card,"В меню" if all_done else "Следующий уровень",func():
		if all_done:_leave_home()
		else:_leave_next()
	,20,teal,16,Color("#263d32") if theme_dark else Color.WHITE)
	next_btn.name="Continue"
	rect(next_btn,.07,.795,.93,.87)
	var row:=HBoxContainer.new()
	card.add_child(row)
	rect(row,.07,.885,.93,.95)
	row.add_theme_constant_override("separation",8)
	var replay:=btn(row,"Повторить",_leave_replay,15,soft,12,ink)
	replay.name="Replay";replay.size_flags_horizontal=SIZE_EXPAND_FILL
	if not all_done:
		var home:=btn(row,"В меню",_leave_home,15,soft,12,ink)
		home.name="Home";home.size_flags_horizontal=SIZE_EXPAND_FILL
	var done:=Store.active_completed().size()
	rect(label(card,"%d из %d картин в альбоме"%[done,Store.IDS.size()],11,muted),.05,.96,.95,.99)

func format_time(ticks:int)->String:
	var seconds:=floori(float(ticks)/90.)
	return "%d:%02d"%[floori(seconds/60.0),seconds%60]

func animate_reveal()->void:
	if entered:return
	entered=true
	picture_card.pivot_offset=picture_card.size*.5
	picture_card.scale=Vector2(.82,.82)
	picture_card.modulate.a=.15
	var tween:=create_tween().set_parallel(true)
	tween.tween_property(picture_card,"scale",Vector2.ONE,.65).set_trans(Tween.TRANS_BACK).set_ease(Tween.EASE_OUT)
	tween.tween_property(picture_card,"modulate:a",1.,.43)
	if is_instance_valid(picture_art):
		picture_art.modulate.a=0.
		tween.tween_property(picture_art,"modulate:a",1.,.75).set_delay(.1)
	for i in stars.size():
		var star:=stars[i]
		var tw:=create_tween()
		tw.tween_interval(.3+i*.085)
		tw.tween_property(star,"modulate:a",1.,.20)
		tw.tween_property(star,"modulate:a",.2,.65)

func _leave_next()->void:
	if navigating or Store.active_completed().size()==Store.IDS.size():return
	var id:=Store.next_level()
	if not Store.is_level_available(id):return
	navigating=true
	next_requested.emit(id)

func _leave_replay()->void:
	if navigating or not Store.is_completed(level_id):return
	navigating=true
	replay_requested.emit(level_id)

func _leave_home()->void:
	if navigating:return
	navigating=true
	home_requested.emit()

func _unhandled_key_input(e:InputEvent)->void:
	if e.is_action_pressed("ui_cancel"):
		_leave_home();get_viewport().set_input_as_handled()

func _notification(what:int)->void:
	if what==NOTIFICATION_WM_GO_BACK_REQUEST and is_node_ready():_leave_home()
