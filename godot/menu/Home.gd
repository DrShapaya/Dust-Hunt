extends "res://menu/ui.gd"

const Trials=preload("res://menu/capacity_trials.gd")
signal start_trial(level_id:String)
signal start_level(level_id: String)
var selected := "fox"
var avatar_id := "fox"
var stage: Control
var view: SubViewport
var room: Node
var room_container: TextureRect
var chrome: Control
var orbit := 0.0
var dragging := false
var folio := 0
var level_group := 0
var album_group := 0
var active_dialog := ""
var layout_queued := false

func _ready() -> void:
	selected=Store.next_level()
	level_group=Store.group_index(selected)
	album_group=level_group
	avatar_id=str(Store.read("avatar","fox"))
	if not Store.AVATARS.has(avatar_id): avatar_id="fox"
	palette()
	var base:=ColorRect.new()
	base.color=Color("#413d34") if theme_dark else Color("#dccab1")
	add_child(base)
	base.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	stage=Control.new()
	add_child(stage)
	room_container=TextureRect.new()
	room_container.expand_mode=TextureRect.EXPAND_IGNORE_SIZE
	room_container.stretch_mode=TextureRect.STRETCH_SCALE
	stage.add_child(room_container)
	view=SubViewport.new()
	view.own_world_3d=true
	view.msaa_3d=Viewport.MSAA_4X
	view.render_target_update_mode=SubViewport.UPDATE_ONCE
	room_container.add_child(view)
	room_container.texture=view.get_texture()
	if ResourceLoader.exists("res://models/HomeRoom.tscn"):
		room=load("res://models/HomeRoom.tscn").instantiate()
		view.add_child(room)
		apply_room()
	room_container.gui_input.connect(orbit_input)
	chrome=Control.new()
	chrome.mouse_filter=Control.MOUSE_FILTER_IGNORE
	stage.add_child(chrome)
	chrome.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	resized.connect(schedule_layout)
	get_window().size_changed.connect(schedule_layout)
	draw_home()

func schedule_layout() -> void:
	if not layout_queued:
		layout_queued=true
		draw_home.call_deferred()

func apply_room() -> void:
	if is_instance_valid(room):
		room.call("set_art",load(Store.art(selected)))
		room.call("set_dark",theme_dark)
		room.call("set_orbit",orbit)
		view.render_target_update_mode=SubViewport.UPDATE_ONCE

func orbit_input(e:InputEvent) -> void:
	if e is InputEventMouse and e.device==InputEvent.DEVICE_ID_EMULATION: return
	if e is InputEventMouseButton and e.button_index==MOUSE_BUTTON_LEFT:
		dragging=e.pressed
	if e is InputEventScreenDrag or (e is InputEventMouseMotion and dragging):
		orbit=clampf(orbit-e.relative.x/maxf(1,stage.size.x)*3.5,-1.2,1.2)
		if is_instance_valid(room):
			room.call("set_orbit",orbit)
			view.render_target_update_mode=SubViewport.UPDATE_ONCE

func draw_home() -> void:
	layout_queued=false
	if not is_instance_valid(chrome) or size.y<10: return
	for n in chrome.get_children():
		chrome.remove_child(n)
		n.queue_free()
	var w:=minf(size.x,minf(size.y*.57,620))
	var h:=size.y
	place(stage,(size.x-w)*.5,0,w,h)
	place(room_container,0,0,w,h*.665)
	# Render the room at the display resolution, not the logical UI resolution.
	var scale_px := Vector2(get_window().size) / get_viewport_rect().size.max(Vector2.ONE)
	view.size=Vector2i((room_container.size*scale_px).round()).max(Vector2i.ONE)
	view.render_target_update_mode=SubViewport.UPDATE_ONCE
	var floor_shade:=Color("#453b30") if theme_dark else Color("#f8e9d1")
	var floor_paper:=Color("#332f29") if theme_dark else Color("#f8f2e7")
	var foot:=gradient_panel(chrome,floor_shade,floor_paper)
	place(foot,0,h*.665,w,h*.335)
	var fade:=gradient_panel(chrome,Color(floor_shade,0.0),floor_shade)
	place(fade,0,h*.627,w,h*.0385)
	var circle:=maxf(w*.123,44)
	var x:=w*.051
	var y:=h*.017
	var safe := DisplayServer.get_display_safe_area()
	var screen := DisplayServer.screen_get_size()
	if OS.has_feature("mobile") and screen.y>0:
		y=maxf(y,safe.position.y*h/screen.y)
	var profile:=btn(chrome,"",open_profile,16,paper,roundi(circle))
	profile.name="Profile"
	place(profile,x,y,circle,circle)
	rect(picture(profile,"avatar_"+avatar_id+".svg"),.08,.08,.92,.92)
	var settings:=btn(chrome,"",open_settings,16,paper,roundi(circle))
	settings.name="Settings"
	place(settings,w-x-circle,y,circle,circle)
	rect(picture(settings,"icon_gear.svg",ink),.215,.215,.785,.785)
	var pill:=btn(chrome,"",open_progress,16,paper,30)
	pill.name="Progress"
	place(pill,w*.376,y+(circle-w*.096)*.5,w*.248,w*.096)
	rect(picture(pill,"icon_paw.svg",Color("#bf6b37")),.13,.22,.35,.78)
	var completed:Array=Store.active_completed()
	rect(label(pill,"%d / %d"%[completed.size(),Store.IDS.size()],roundi(w*.0415),ink,true),.35,0,.91,1)
	var logo:=picture(chrome,"wordmark_dark.png" if theme_dark else "wordmark_light.png")
	logo.name="WorkshopWordmark"
	logo.accessibility_name="Мастерская чистоты. Dust Hunt"
	place(logo,0,h*.1045,w,w*87.0/390.0)
	for i in 2:
		var sand:=i==0
		var b:=btn(chrome,"",open_levels if sand else Callable(),16,paper,roundi(w*.053))
		b.name="Sand" if sand else "Carpets"
		if sand: b.add_theme_stylebox_override("normal",box(paper,roundi(w*.053),teal,2))
		var bw:=w*.4346
		var bh:=h*.1505
		place(b,w*(.0515 if sand else .514),h*.646,bw,bh)
		var clip:=panel(b,Color.WHITE,roundi(w*.033))
		clip.clip_children=CanvasItem.CLIP_CHILDREN_ONLY
		place(clip,w*.02,w*.023,bw-w*.04,bh-w*.118)
		var cover:=picture(clip,"sand.png" if sand else "carpet.png",Color("#cdcbc6") if theme_dark else Color.WHITE,true)
		rect(cover,0,0,1,1)
		if sand:
			var tick:=panel(b,Color("#287365"),18,Color.WHITE,2)
			place(tick,bw-w*.093,w*.032,w*.066,w*.066)
			rect(picture(tick,"icon_check.svg"),.17,.17,.83,.83)
		var nam:=label(b,"Песок" if sand else "Ковры",roundi(w*.0415),ink,true,HORIZONTAL_ALIGNMENT_LEFT)
		place(nam,w*.028,bh-w*.094,bw*.45,w*.061)
		var note:=label(b,("Уровень "+str(Store.IDS.find(selected)+1)) if sand else "В разработке",maxi(9,roundi(w*(.0255 if sand else .0222))),muted,false,HORIZONTAL_ALIGNMENT_RIGHT)
		place(note,bw*.43,bh-w*.091,bw*.51,w*.061)
	var play:=btn(chrome,"",func():launch_level(Store.next_level()),24,Color("#28796c"),roundi(w*.0475),Color.WHITE)
	play.name="Play"
	var ps:=box(Color("#28796c"),roundi(w*.0475),Color("#327769"),1)
	ps.shadow_color=Color("#18594d")
	ps.shadow_size=1
	ps.shadow_offset=Vector2(0,3)
	play.add_theme_stylebox_override("normal",ps)
	place(play,w*.0515,h*.8195,w*.897,h*.0745)
	rect(picture(play,"icon_play.svg"),.34,.32,.407,.68)
	rect(label(play,"Играть",roundi(w*.0655),Color.WHITE,true),.405,0,.687,1)
	var nav:=panel(chrome,Color("#35332b") if theme_dark else Color("#fffaf0"))
	place(nav,0,h*.9145,w,h*.0855)
	var navrule:=panel(nav,muted.darkened(.1) if theme_dark else Color("#ded0ba"))
	place(navrule,0,0,w,1)
	for i in 3:
		var nb:=btn(nav,"",open_gallery if i==0 else (open_workshop if i==2 else Callable()),12)
		nb.name=["Album","HomeTab","Workshop"][i]
		rect(nb,i/3.0,0,(i+1)/3.0,1)
		var col:=teal if i==1 else muted
		var icon:=picture(nb,"icon_"+str(["album","home","wrench"][i])+".svg",col)
		rect(icon,.40,.16,.60,.65)
		rect(label(nb,["Альбом","Главная","Мастерская"][i],roundi(w*.0315),col),0,.55,1,.82 if i==2 else .95)
		if i==2:rect(label(nb,"Испытания" if Trials.enabled() else "Скоро",roundi(w*.024),muted),0,.81,1,.99)

func tile(p:Node,id:String,avatar:bool,chosen:bool,cb:Callable) -> Button:
	var n:=btn(p,"",cb,15,soft,13)
	n.name=id
	n.custom_minimum_size=Vector2(70,87)
	n.size_flags_horizontal=SIZE_EXPAND_FILL
	if chosen: n.add_theme_stylebox_override("normal",box(soft,13,teal,2))
	rect(picture(n,("avatar_"+id+".svg") if avatar else Store.art(id)),.12,.07,.88,.72)
	var caption:=label(n,Store.title(id) if avatar else str(Store.IDS.find(id)+1)+". "+Store.title(id),11,ink)
	caption.autowrap_mode=TextServer.AUTOWRAP_WORD_SMART
	rect(caption,.02,.65,.98,1.)
	return n

func open_profile() -> void:
	active_dialog="profile"
	modal("Личная мастерская","Мой профиль")
	label(body,"Выбери аватар для своей истории.",14,muted,false,HORIZONTAL_ALIGNMENT_LEFT)
	var grid:=GridContainer.new()
	grid.columns=3
	body.add_child(grid)
	for id:String in Store.AVATARS:
		tile(grid,id,true,id==avatar_id,func():avatar_id=id;Store.save("avatar",id);draw_home();dismiss())

func launch_level(id:String) -> void:
	if not Store.is_level_available(id):return
	Store.save("lastLevel",id)
	dismiss()
	start_level.emit(id)

func open_levels() -> void:
	level_group=Store.group_index(Store.next_level())
	show_catalog(false)

func open_gallery() -> void:
	album_group=Store.group_index(Store.next_level())
	show_catalog(true)

func show_catalog(album:bool) -> void:
	active_dialog="gallery" if album else "levels"
	modal("Коллекция мастерской" if album else "Режим «Песок»","Альбом" if album else "Выбор уровня")
	var group:=album_group if album else level_group
	var done:=Store.active_completed()
	var next:=Store.next_level()
	var tabs:=GridContainer.new()
	tabs.columns=2
	body.add_child(tabs)
	for i in Store.GROUPS.size():
		var tab_index:=i
		var first:int=Store.STARTS[i]
		var count:=0
		for j in range(first,mini(first+8,Store.IDS.size())):
			if done.has(Store.IDS[j]):count+=1
		var b:=btn(tabs,"%s  %d/8"%[Store.GROUPS[i],count],func():
			if album:album_group=tab_index
			else:level_group=tab_index
			show_catalog(album)
		,12,teal if group==i else soft,12,Color.WHITE if group==i else ink)
		b.name="Category_%d"%i
		b.custom_minimum_size=Vector2(0,39)
		b.size_flags_horizontal=SIZE_EXPAND_FILL
	label(body,"Собранные картины" if album else "Проходи уровни по порядку",14,muted,false,HORIZONTAL_ALIGNMENT_LEFT)
	var grid:=GridContainer.new()
	grid.columns=2
	grid.add_theme_constant_override("h_separation",8)
	grid.add_theme_constant_override("v_separation",8)
	body.add_child(grid)
	for n in range(Store.STARTS[group],mini(Store.STARTS[group]+8,Store.IDS.size())):
		var id:String=Store.IDS[n]
		catalog_card(grid,id,album,done.has(id),id==next)

func catalog_card(parent:Node,id:String,album:bool,done:bool,next:bool) -> void:
	var enabled:=done or (next and not album)
	var action:=Callable()
	if enabled:
		action=func():
			if album:open_album_picture(id)
			else:launch_level(id)
	var b:=btn(parent,"",action,14,soft,15)
	b.name=id
	b.custom_minimum_size=Vector2(0,112)
	b.size_flags_horizontal=SIZE_EXPAND_FILL
	b.accessibility_name=("Уровень %d"%[Store.IDS.find(id)+1])+(" — пройден" if done else (" — доступен" if enabled else " — закрыт"))
	if next and not done and not album:
		b.add_theme_stylebox_override("normal",box(soft,15,teal,2))
	if done:
		var art:=Store.album_art(id)
		if ResourceLoader.exists(art):rect(picture(b,art),.10,.06,.90,.70)
		var check:=panel(b,teal,14,Color.WHITE,1)
		rect(check,.79,.05,.97,.30)
		rect(picture(check,"icon_check.svg"),.16,.16,.84,.84)
	else:
		var badge:=panel(b,paper,30,teal if enabled else muted,1)
		rect(badge,.30,.08,.70,.64)
		rect(label(badge,"?",36,teal if enabled else muted,true),0,0,1,1)
		if not enabled:rect(picture(b,"icon_lock.svg",muted),.79,.075,.94,.28)
	var caption:=label(b,"%d. %s"%[Store.IDS.find(id)+1,Store.title(id)] if done else "Уровень %d"%[Store.IDS.find(id)+1],12,ink,true)
	caption.autowrap_mode=TextServer.AUTOWRAP_WORD_SMART
	rect(caption,.04,.67,.96,.85 if not done else .97)
	if not done:
		rect(label(b,"Играть" if enabled else "Закрыт",11,teal if enabled else muted),0,.84,1,.99)

func open_album_picture(id:String) -> void:
	if not Store.is_completed(id):return
	active_dialog="gallery"
	modal("Собранная картина",Store.title(id))
	var path:=Store.album_art(id)
	if ResourceLoader.exists(path):
		var art:=picture(body,path)
		art.custom_minimum_size.y=minf(size.y*.46,340)
	label(body,"Уровень %d • Пройден"%[Store.IDS.find(id)+1],14,teal,true)
	row_button(body,"К альбому",func():show_catalog(true))

func open_progress() -> void:
	active_dialog="progress"
	modal("Песочная коллекция","Мой прогресс")
	var done:=Store.active_completed()
	label(body,"Завершено: %d из %d"%[done.size(),Store.IDS.size()],17,ink,false,HORIZONTAL_ALIGNMENT_LEFT)
	for i in Store.GROUPS.size():
		var count:=0
		for j in range(Store.STARTS[i],mini(Store.STARTS[i]+8,Store.IDS.size())):
			if done.has(Store.IDS[j]):count+=1
		label(body,"%s · %d / 8"%[Store.GROUPS[i],count],15,ink,true,HORIZONTAL_ALIGNMENT_LEFT)
		var meter:=ProgressBar.new()
		meter.max_value=8
		meter.value=count
		meter.show_percentage=false
		meter.custom_minimum_size.y=12
		meter.add_theme_stylebox_override("fill",box(teal,5))
		meter.add_theme_stylebox_override("background",box(soft,5))
		body.add_child(meter)

func open_workshop() -> void:
	active_dialog="workshop"
	if Trials.enabled():
		modal("Мастерская","Испытания на ёмкость")
		var intro:=label(body,"У каждого робота свой объём. Сначала выберите рисунок, затем отправляйте роботов из первого ряда. Одновременно на поле до пяти.",14,muted)
		intro.autowrap_mode=TextServer.AUTOWRAP_WORD_SMART
		for key in Trials.IDS:
			var id:String=key
			var title:String="%s · %d роботов%s"%[Trials.TITLES[id],Trials.COUNTS[id]," ✓" if Trials.completed(id) else ""]
			row_button(body,title,func():start_trial.emit(id))
		row_button(body,"Назад",dismiss,true)
		return
	modal("Мастерская","Скоро")
	label(body,"Этот раздел появится в одном из следующих обновлений.",14,muted)
	row_button(body,"Понятно",dismiss,true)

func open_settings() -> void:
	active_dialog="settings"
	modal("Мастерская чистоты","Настройки")
	settings_fields(func(key):
		if key=="dark":
			palette()
			apply_room()
			draw_home()
			open_settings.call_deferred()
	)
	row_button(body,"Готово",dismiss,true)

func _unhandled_key_input(e:InputEvent) -> void:
	if e.is_action_pressed("ui_cancel") and is_instance_valid(shade):
		dismiss()
		get_viewport().set_input_as_handled()

func _notification(what:int) -> void:
	if what==NOTIFICATION_WM_GO_BACK_REQUEST:
		if is_instance_valid(shade): dismiss()
		else: get_tree().quit()
	if what==NOTIFICATION_APPLICATION_RESUMED and is_instance_valid(view):
		view.render_target_update_mode=SubViewport.UPDATE_ONCE
func gradient_panel(parent:Node, top:Color, bottom:Color) -> TextureRect:
	var gd:=Gradient.new()
	gd.colors=PackedColorArray([top,bottom])
	var tex:=GradientTexture2D.new()
	tex.gradient=gd
	tex.width=2
	tex.height=128
	tex.fill_from=Vector2(.5,0)
	tex.fill_to=Vector2(.5,1)
	var n:=TextureRect.new()
	n.texture=tex
	n.expand_mode=TextureRect.EXPAND_IGNORE_SIZE
	n.stretch_mode=TextureRect.STRETCH_SCALE
	n.mouse_filter=Control.MOUSE_FILTER_IGNORE
	parent.add_child(n)
	return n

