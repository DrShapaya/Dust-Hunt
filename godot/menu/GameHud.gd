extends "res://menu/ui.gd"

signal pause_changed(paused:bool)
signal speed_changed(multiplier:int)
signal restart_requested
signal exit_requested
signal settings_changed(settings:Dictionary)
signal level_requested(id:String)

var level_id := "fox"
var paused := false
var speed := 1
var free_slots := 5
var complete := false
var tag_y := -1.0
var tag_min_y := 100.0
var chrome: Control
var level_tag: Panel
var dispatch_ticket := 0
var status: Label
var speed_btn: Button
var note_timer: Timer
var unlocked := false
var beat := 0
var wav_cache := {}
var audio_players: Array[AudioStreamPlayer] = []
const MELODY=[60,64,67,71,69,67,64,62,57,60,64,67,65,64,62,55]

func _ready() -> void:
	palette()
	mouse_filter=Control.MOUSE_FILTER_IGNORE
	process_mode=Node.PROCESS_MODE_ALWAYS
	chrome=Control.new()
	chrome.mouse_filter=Control.MOUSE_FILTER_IGNORE
	add_child(chrome)
	chrome.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	for i in 5:
		var player:=AudioStreamPlayer.new()
		audio_players.append(player)
		add_child(player)
	note_timer=Timer.new()
	note_timer.wait_time=.66
	note_timer.timeout.connect(music_note)
	add_child(note_timer)
	resized.connect(draw_hud)
	draw_hud()

func set_level(id:String) -> void:
	level_id=id if Store.IDS.has(id) else "fox"
	if is_node_ready(): draw_hud()

func set_free_slots(free:int,level_done:bool=false) -> void:
	free_slots=clampi(free,0,5)
	complete=level_done
	if is_instance_valid(status):
		status.text=status_text()

func status_text() -> String:
	return "Уборка завершена" if complete else ("Все пять мест заняты" if free_slots==0 else "Свободные места: %d из 5"%free_slots)

func show_dispatch_status(reason: String) -> void:
	var messages := {
		"full":"Нет мест. Дождись свободного слота.",
		"duplicate":"Этот цвет уже убирают.",
		"reserve":"Сначала выбери этот цвет в другой колонке.",
		"finished":"Этот цвет уже убран.",
		"enclosed":"Нет прохода. Выбери другой цвет.",
	}
	if not messages.has(reason) or not is_instance_valid(chrome): return
	dispatch_ticket+=1
	var ticket:=dispatch_ticket
	var previous:=chrome.get_node_or_null("DispatchNotice")
	if previous:
		chrome.remove_child(previous)
		previous.queue_free()
	var notice:=panel(chrome,ink,12)
	notice.name="DispatchNotice"
	notice.mouse_filter=Control.MOUSE_FILTER_IGNORE
	var w:=minf(size.x-24.,350.)
	place(notice,(size.x-w)*.5,maxf(104.,size.y-93.),w,37.)
	var text:=label(notice,messages[reason],13,paper,true)
	text.mouse_filter=Control.MOUSE_FILTER_IGNORE
	rect(text,.025,0,.975,1.)
	await get_tree().create_timer(1.5).timeout
	if is_instance_valid(notice) and ticket==dispatch_ticket:notice.queue_free()

func set_level_tag_y(y:float) -> void:
	tag_y=y
	move_tag()

func move_tag() -> void:
	if is_instance_valid(level_tag):
		place(level_tag,size.x*.5-43,maxf(tag_min_y,(tag_y if tag_y>=0 else size.y*.22)-43),86,24)

func draw_hud() -> void:
	if not is_instance_valid(chrome) or size.x<10: return
	for n in chrome.get_children():
		chrome.remove_child(n)
		n.queue_free()
	var safe:=DisplayServer.get_display_safe_area()
	var screen:=DisplayServer.screen_get_size()
	var y:=10.0
	if OS.has_feature("mobile") and screen.y>0: y=maxf(10,safe.position.y*size.y/screen.y)
	var brand:=panel(chrome,paper,13)
	place(brand,12,y+4,99,36)
	rect(label(brand,"DUST HUNT",14,ink,true),0,0,1,1)
	var bar:=panel(chrome,paper,14)
	place(bar,size.x-129,y,117,49)
	var p:=btn(bar,"",func():feedback();set_paused(true),16)
	p.name="Pause"
	place(p,2,2,46,45)
	rect(picture(p,"icon_pause.svg",ink),.30,.26,.70,.74)
	speed_btn=btn(bar,"",toggle_speed,14,ink if speed==3 else Color.TRANSPARENT,10)
	speed_btn.name="Speed"
	place(speed_btn,49,2,65,45)
	var tint:=paper if speed==3 else ink
	rect(picture(speed_btn,"icon_speed.svg",tint),.13,.30,.47,.70)
	rect(label(speed_btn,"×3",14,tint),.48,0,.91,1)
	var sc:=ScrollContainer.new()
	sc.horizontal_scroll_mode=ScrollContainer.SCROLL_MODE_AUTO
	sc.vertical_scroll_mode=ScrollContainer.SCROLL_MODE_DISABLED
	sc.add_theme_stylebox_override("panel",box(paper,10))
	chrome.add_child(sc)
	place(sc,12,y+53,size.x-24,33)
	tag_min_y=sc.position.y+sc.size.y+4.
	var row:=HBoxContainer.new()
	row.add_theme_constant_override("separation",1)
	sc.add_child(row)
	for id:String in Store.IDS:
		var group_index:=Store.STARTS.find(Store.IDS.find(id))
		if group_index>=0:
			label(row,Store.GROUPS[group_index],12,muted,true)
		var sel:=id==level_id
		var b:=btn(row,Store.title(id),func():
			if id!=level_id:
				Store.save("lastLevel",id)
				level_requested.emit(id)
		,12,ink if sel else Color.TRANSPARENT,8,paper if sel else ink)
		b.custom_minimum_size=Vector2(maxf(44,b.get_minimum_size().x+12),30)
		if sel: sc.ensure_control_visible.call_deferred(b)
	level_tag=panel(chrome,paper,15)
	rect(label(level_tag,str(Store.IDS.find(level_id)+1)+" уровень",13,ink),0,0,1,1)
	move_tag()
	var badge:=panel(chrome,paper,13)
	var bottom:=maxf(10,(screen.y-safe.end.y)*size.y/screen.y) if OS.has_feature("mobile") and screen.y>0 else 10.0
	place(badge,(size.x-176)*.5,size.y-bottom-27,176,27)
	status=label(badge,status_text(),12,ink)
	rect(status,0,0,1,1)

func toggle_speed() -> void:
	speed=1 if speed==3 else 3
	speed_changed.emit(speed)
	feedback()
	draw_hud()

func set_paused(value:bool) -> void:
	if paused==value:return
	paused=value
	pause_changed.emit(paused)
	if paused:
		if note_timer: note_timer.stop()
		for a in audio_players:
			a.stop()
		open_pause()
	else:
		clear_modal()
		if unlocked and bool(Store.read("musicVolume",24)) and note_timer:
			note_timer.start()

func dismiss() -> void:
	set_paused(false)

func open_pause() -> void:
	modal("ПЕСОЧНАЯ МАСТЕРСКАЯ","Пауза")
	label(body,"Игра остановлена. Настрой игру под себя.",13,muted,false,HORIZONTAL_ALIGNMENT_LEFT)
	settings_fields(func(key):
		settings_changed.emit(Store.get_settings())
		if key=="dark":
			palette()
			draw_hud()
			open_pause.call_deferred()
	)
	row_button(body,"Продолжить",func():set_paused(false),true)
	row_button(body,"Заново",func():set_paused(false);restart_requested.emit())
	row_button(body,"Выйти в меню",func():set_paused(false);exit_requested.emit())

func tone(freq:float, finish:float, length:float, peak:float, volume:int) -> void:
	if volume<=0:return
	var key:="%s:%s:%s"%[freq,finish,length]
	if not wav_cache.has(key):
		var wave:=AudioStreamWAV.new()
		wave.format=AudioStreamWAV.FORMAT_16_BITS
		wave.mix_rate=22050
		var samples:=int(length*wave.mix_rate)
		var data:=PackedByteArray()
		data.resize(samples*2)
		var phase:=0.0
		for i in samples:
			var t:=float(i)/wave.mix_rate
			var hz:=freq*pow(finish/freq,clampf(t/(.68*length),0,1))
			var attack:=minf(.03,length*.18)
			var env:=minf(1,t/attack)*exp(-7.0*maxf(0,t-attack)/maxf(.001,length-attack))
			phase+=TAU*hz/wave.mix_rate
			data.encode_s16(i*2,roundi(32767*sin(phase)*env))
		wave.data=data
		wav_cache[key]=wave
	for p in audio_players:
		if not p.playing:
			p.stream=wav_cache[key]
			p.volume_db=linear_to_db(peak*pow(volume*.01,2))
			p.play()
			break

func feedback(kind:String="tap") -> void:
	if not is_node_ready():return
	var cfg:=Store.get_settings()
	if not unlocked:
		unlocked=true
		if not paused and cfg.musicVolume>0:music_note();note_timer.start()
	if OS.has_feature("mobile") and cfg.vibration:
		Input.vibrate_handheld(22 if kind=="done" else 14)
	tone(523 if kind=="done" else 330,784 if kind=="done" else 440,.12,.085,cfg.sfxVolume)

func music_note() -> void:
	if paused:return
	var vol:int=Store.read("musicVolume",24)
	var hz:=440*pow(2,(MELODY[beat%MELODY.size()]-69)/12.0)
	tone(hz,hz,.52,.11,vol)
	if beat%4==0:tone(hz*.5,hz*.5,1.0,.07,vol)
	beat+=1

func _unhandled_key_input(e:InputEvent) -> void:
	if e.is_action_pressed("ui_cancel"):
		set_paused(not paused)
		get_viewport().set_input_as_handled()

func _notification(what:int) -> void:
	if what==NOTIFICATION_WM_GO_BACK_REQUEST and is_node_ready():
		set_paused(not paused)
	if what==NOTIFICATION_APPLICATION_PAUSED and is_node_ready():
		set_paused(true)
