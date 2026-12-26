extends Control
## Canvas-only badges. No interception of existing tap/drag or 3D geometry.
const FACE = preload("res://menu/assets/nunito1.ttf")
var poses: Array = []
var slots: Array = []
var palette_colors: Array[Color] = []
var cam: Camera3D
var is_dark := false
var strip_y := 64.
var suppress := false
var active := false
var queue_hit_regions:Dictionary={}
var shown_queue_ids:Array[int]=[]
var paper:=Color("#fffaf0")
var ink:=Color("#40362d")
var soft:=Color("#efe3cd")
var outline:=Color("#c1ab96")
var free_tint:=Color("#a89783")
var full_tint:=Color("#28776b")
# Draw commands are retained by CanvasItem. The stationary rack must not rebuild
# just because an unrelated active robot moved, or a single slot number changed.
var _strip:Control
var _badges:Control
var _strip_key:Array=[]
var _badge_key:Array=[]
var _styles:Dictionary={}


func _ready() -> void:
	mouse_filter=Control.MOUSE_FILTER_IGNORE
	set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	# Keep the original compositing order: strip first, then badges, then HUD.
	_strip=Control.new()
	_strip.name="CapacityStrip"
	_strip.mouse_filter=Control.MOUSE_FILTER_IGNORE
	add_child(_strip)
	_strip.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	_strip.draw.connect(_draw_strip)
	_badges=Control.new()
	_badges.name="CapacityBadges"
	_badges.mouse_filter=Control.MOUSE_FILTER_IGNORE
	add_child(_badges)
	_badges.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	_badges.draw.connect(_draw_badges)
	resized.connect(_invalidate_layers)

func update_layout(state:Dictionary, colors:Array[Color], camera:Camera3D, y:float, night:bool, paused:bool) -> void:
	active=bool(state.get("stage",{}).get("capacityMode",false))
	poses=state.get("poses",[])
	slots=state.get("slots",[])
	palette_colors=colors
	cam=camera
	strip_y=y
	is_dark=night
	suppress=paused
	paper=Color("#453b32") if night else Color("#fff9ee")
	ink=Color("#f5ead9") if night else Color("#302921")
	soft=Color("#62564a") if night else Color("#efe3cd")
	outline=Color("#8e7764") if night else Color("#c6b39a")
	free_tint=Color("#aa9885") if night else Color("#877766")
	full_tint=Color("#7acabc") if night else Color("#28776b")
	visible=active and not suppress
	_schedule_layers()

func _invalidate_layers() -> void:
	_strip_key.clear()
	_badge_key.clear()
	if is_instance_valid(_strip):_strip.queue_redraw()
	if is_instance_valid(_badges):_badges.queue_redraw()

func _layout_key() -> Array:
	return [active,suppress,cam!=null,size,ui_density(),strip_y,is_dark,palette_colors.duplicate()]

func _schedule_layers() -> void:
	if not is_instance_valid(_strip) or not is_instance_valid(_badges):return
	var strip_key:=_layout_key()
	var badge_key:=strip_key.duplicate()
	if active and not suppress and cam!=null:
		var by_id:Dictionary={}
		var active_by_color:Dictionary={}
		for p in poses:
			by_id[int(p.id)]=p
			if p.phase in ["working","transfer","docked"]:
				var c:int=int(p.color)
				active_by_color[c]=int(active_by_color.get(c,0))+1
		for i in 5:
			var lease=slots[i] if i<slots.size() else null
			if lease==null or not by_id.has(int(lease.id)):
				strip_key.append(null)
			else:
				var p:Dictionary=by_id[int(lease.id)]
				strip_key.append([int(p.color),int(p.get("quota",0)),int(p.get("filled",0))])
		# Use the exact same sort including non-drawn poses: tie ordering of
		# equal Z rows is the same as the unchanged placement algorithm.
		var sorted:=poses.duplicate()
		sorted.sort_custom(func(a,b):return float(a.z)>float(b.z))
		badge_key.append([cam.get_camera_transform(),cam.projection,cam.keep_aspect,cam.size,cam.fov,cam.near,cam.far,cam.get_viewport().get_visible_rect().size])
		for p in sorted:
			if not p.has("quota") or p.phase=="gone":continue
			if p.phase!="queue" and p.phase!="exit" and int(active_by_color.get(int(p.color),0))<=1:continue
			badge_key.append([int(p.id),p.phase,int(p.color),int(p.get("rank",-1)),float(p.x),float(p.z),int(p.quota),int(p.get("filled",0))])
	# Equality uses all actual draw dependencies rather than a lossy hash or
	# time threshold. A changed count updates immediately; stable commands
	# remain in RenderingServer even while the 3D scene is animated.
	if strip_key!=_strip_key:
		_strip_key=strip_key
		_strip.queue_redraw()
	if badge_key!=_badge_key:
		_badge_key=badge_key
		_badges.queue_redraw()

func ui_density() -> float:
	if size.x<1. or size.y<1.:return 1.
	var physical:=get_window().size
	var scale:=minf(float(physical.x)/size.x,float(physical.y)/size.y)
	return clampf(1./maxf(.1,scale),1.,1.40)

func queue_pick(point:Vector2)->int:
	if not active or suppress or not visible or not Rect2(Vector2.ZERO,size).has_point(point):return -1
	for id in queue_hit_regions:
		if queue_hit_regions[id].has_point(point):return int(id)
	return -1

func queue_badge_center(id:int):
	return queue_hit_regions[id].get_center() if queue_hit_regions.has(id) else null

func _box(layer:Control,r:Rect2,bg:Color,stroke:Color,rad:int=8) -> void:
	var key:=[bg,stroke,rad]
	if not _styles.has(key):
		var st:=StyleBoxFlat.new()
		st.bg_color=bg
		st.border_color=stroke
		st.set_border_width_all(1)
		st.set_corner_radius_all(rad)
		_styles[key]=st
	layer.draw_style_box(_styles[key],r)

func _txt(layer:Control,r:Rect2, msg:String, px:int,fg:Color=Color.WHITE) -> void:
	var actual:=roundi(float(px)*ui_density())
	layer.draw_string(FACE,Vector2(r.position.x,r.position.y+(r.size.y+FACE.get_ascent(actual)-FACE.get_descent(actual))*.5),msg,HORIZONTAL_ALIGNMENT_CENTER,r.size.x,actual,fg)

func _swatch(layer:Control,r:Rect2,c:Color) -> void:
	_box(layer,r,c,outline,3)

func _draw_strip() -> void:
	if not active or suppress or cam==null or size.x<50.:return
	var by_id:Dictionary={}
	for p in poses:by_id[int(p.id)]=p
	var d:=ui_density()
	var gap:=4.*d
	var card_w:=minf(92.*d,(size.x-16.*d-4.*gap)/5.)
	var card_h:=42.*d
	var card_y:=strip_y+17.*d
	var x0:=(size.x-(5.*card_w+4.*gap))*.5
	_txt(_strip,Rect2(Vector2(0,strip_y),Vector2(size.x,15.*d)),"Остаток / ёмкость",12,ink)
	# A compact per-lease panel uses quantities, never technical job IDs.
	for i in 5:
		var r:=Rect2(Vector2(x0+i*(card_w+gap),card_y),Vector2(card_w,card_h))
		var lease=slots[i] if i<slots.size() else null
		if lease==null or not by_id.has(int(lease.id)):
			var empty_bg:=paper
			empty_bg.a=.48
			_box(_strip,r,empty_bg,outline,9)
			_txt(_strip,r,"—",15,free_tint)
			continue
		_box(_strip,r,paper,outline,9)
		var p:Dictionary=by_id[int(lease.id)]
		var quota:=int(p.get("quota",0))
		var filled:=int(p.get("filled",0))
		if quota<=0:continue
		var accent:=palette_colors[int(p.color)]
		_swatch(_strip,Rect2(r.position+Vector2(4,6)*d,Vector2(9,9)*d),accent)
		_txt(_strip,Rect2(r.position+Vector2(14,2)*d,Vector2(card_w-16*d,18*d)),str(quota-filled),15,full_tint if filled==quota else ink)
		_txt(_strip,Rect2(r.position+Vector2(2,20)*d,Vector2(card_w-4*d,14*d)),"/ %d"%quota,12,ink)
		_strip.draw_rect(Rect2(r.position+Vector2(6,37)*d,Vector2(card_w-12*d,3*d)),soft)
		_strip.draw_rect(Rect2(r.position+Vector2(6,37)*d,Vector2((card_w-12*d)*float(filled)/float(quota),3*d)),full_tint if filled==quota else accent)

func _draw_badges() -> void:
	queue_hit_regions.clear();shown_queue_ids.clear()
	if not active or suppress or cam==null or size.x<50.:return
	var d:=ui_density()
	var gap:=4.*d
	var card_w:=minf(92.*d,(size.x-16.*d-4.*gap)/5.)
	var card_h:=42.*d
	var card_y:=strip_y+17.*d
	var x0:=(size.x-(5.*card_w+4.*gap))*.5
	var occupied:Array[Rect2]=[]
	for i in 5:occupied.append(Rect2(Vector2(x0+i*(card_w+gap),card_y),Vector2(card_w,card_h)))
	# Each ready tray keeps its physical hit target and the optional large
	# capacity capsule. Actual job ID remains the immutable internal identity.
	# A moving body is annotated only when another of the same colour is active;
	# the remaining quantity disambiguates it without cluttering the artwork.
	var active_by_color:Dictionary={}
	for p in poses:
		if p.phase in ["working","transfer","docked"]:
			var c:int=int(p.color)
			active_by_color[c]=int(active_by_color.get(c,0))+1
	var sorted:=poses.duplicate()
	sorted.sort_custom(func(a,b):return float(a.z)>float(b.z))
	for p in sorted:
		if not p.has("quota") or p.phase=="gone":continue
		var is_queue:bool=p.phase=="queue"
		var is_exit:bool=p.phase=="exit"
		if not is_queue and not is_exit and int(active_by_color.get(int(p.color),0))<=1:continue
		var column_pixels:=cam.unproject_position(Vector3(3.1,.74,float(p.z))).distance_to(cam.unproject_position(Vector3(0.,.74,float(p.z))))
		var wid:=clampf(column_pixels-7.*d,48.*d,64.*d) if is_queue else (21.*d if is_exit else 48.*d)
		var ht:=21.*d if is_queue else 18.*d
		var projected:=cam.unproject_position(Vector3(float(p.x),.74,float(p.z)))
		# Physical rows below the playable viewport must not be clamped into ghost labels.
		if is_queue and not Rect2(0,card_y+card_h,size.x,maxf(0.,size.y-card_y-card_h-36.)).has_point(projected):continue
		var y:=projected.y-ht-4.*d
		var best:=Rect2(Vector2(clampf(projected.x-wid*.5,4.,size.x-wid-4.),clampf(y,card_y+card_h+5.,size.y-ht-38.)),Vector2(wid,ht))
		var found:=false
		for off in [Vector2.ZERO,Vector2(-wid-3.,0),Vector2(wid+3.,0),Vector2(0,-ht-4.),Vector2(0,ht+4.),Vector2(-wid*.65,-ht-4.),Vector2(wid*.65,-ht-4.)]:
			var test:=Rect2(best.position+off,best.size)
			if not Rect2(4,card_y+card_h+3.,size.x-8.,size.y-card_y-card_h-44.).encloses(test):continue
			var overlap:=false
			for r in occupied:
				if r.grow(2.).intersects(test):overlap=true;break
			if not overlap:
				best=test;found=true;break
		if not found:continue
		occupied.append(best)
		if is_queue:
			shown_queue_ids.append(int(p.id))
			if int(p.rank)==0:queue_hit_regions[int(p.id)]=best
		var col:=palette_colors[int(p.color)]
		if not is_queue:
			_badges.draw_line(projected,Vector2(best.get_center().x,best.end.y),outline,1.0,true)
		_box(_badges,best,paper,outline,7)
		if is_queue:
			_swatch(_badges,Rect2(best.position+Vector2(4,6)*d,Vector2(9,9)*d),col)
			_txt(_badges,Rect2(best.position+Vector2(14,0)*d,Vector2(wid-16*d,ht)),str(int(p.quota)),14,ink)
		elif is_exit:
			_txt(_badges,best,"✓",13,full_tint)
		else:
			_txt(_badges,best,str(int(p.quota)-int(p.filled)),13,ink)
