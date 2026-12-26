extends Node3D
## Native Android/desktop scene. A single MultiMesh mirrors the original fixed 90 Hz grain field.
signal exit_to_home
signal level_completed(level_id: String)
const Store = preload("res://menu/menu_store.gd")
const CrystalShader = preload("res://gameplay/Grain.gdshader")
const Stage = preload("res://models/StageProps.gd")
const VacuumScene = preload("res://models/Vacuum.tscn")
const HudScene = preload("res://menu/GameHud.tscn")
const CapacityOverlay = preload("res://gameplay/CapacityOverlay.gd")
var level_id := "fox"
var kernel
var camera := Camera3D.new()
var props = Stage.new()
var grains := MultiMeshInstance3D.new()
var mm := MultiMesh.new()
var robots := {}
var hud
var capacity_overlay
var state := {}
var colors: Array[Color] = []
var fixed_credit := 0.0
var frame_credit := 0.0
var speed := 1
var paused := false
var cursor := Line2D.new()
var pointer := -99
var completed := false
var dark := false
var camera_pan := 0.
var camera_half_width := 0.
# Read-only peek at the rest of the physical FIFO. Release returns to the board.
var queue_peek := 0.0
var peek_start_offset := 0.0
var peek_origin := Vector2.ZERO
var peek_pointer := -99
var peek_dragging := false

func setup(id: String) -> void:
	if not Store.is_level_available(id):return
	level_id = id
	if is_node_ready():
		_reset.call_deferred()

func _ready() -> void:
	camera.projection = Camera3D.PROJECTION_ORTHOGONAL
	camera.keep_aspect = Camera3D.KEEP_HEIGHT
	camera.near = .1
	camera.far = 150.
	add_child(camera)
	camera.current = true
	add_child(props)
	add_child(grains)
	grains.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON
	var sun := DirectionalLight3D.new()
	add_child(sun)
	sun.position=Vector3(-4.7,9.8,-4.2)*3.
	sun.look_at(Vector3.ZERO,Vector3.UP)
	sun.shadow_enabled=true
	sun.directional_shadow_mode = DirectionalLight3D.SHADOW_ORTHOGONAL
	sun.directional_shadow_max_distance=70.
	var layer:=CanvasLayer.new()
	add_child(layer)
	capacity_overlay=CapacityOverlay.new()
	layer.add_child(capacity_overlay)
	hud=HudScene.instantiate()
	layer.add_child(hud)
	hud.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	layer.add_child(cursor)
	cursor.width=1.5
	cursor.default_color=Color(1.,.98,.9,.72)
	cursor.closed=true
	cursor.hide()
	hud.pause_changed.connect(_pause)
	hud.speed_changed.connect(func(s:int): speed=s)
	hud.restart_requested.connect(func(): _reset.call_deferred())
	hud.exit_requested.connect(func(): exit_to_home.emit())
	hud.settings_changed.connect(_settings)
	get_viewport().size_changed.connect(_frame_camera)
	_reset()

func _reset() -> void:
	_release_cursor()
	peek_pointer=-99; peek_dragging=false; queue_peek=0.0
	camera_pan=0.;camera_half_width=0.
	paused=false; speed=1; completed=false; fixed_credit=0.; frame_credit=0.
	kernel=null
	if ClassDB.class_exists(&"DustNativeKernel"):
		kernel=ClassDB.instantiate(&"DustNativeKernel")
	else:
		var script=load("res://gameplay/SandKernel.js")
		if script==null or not script.can_instantiate():
			push_error("Native sand CPU extension could not load."); return
		kernel=script.new()
	kernel.init_level(level_id)
	state=JSON.parse_string(kernel.snapshot_json())
	colors.clear()
	for rgb in state.palette:
		colors.append(Color(float(rgb[0])/255.,float(rgb[1])/255.,float(rgb[2])/255.))
	for r in robots.values():
		r.queue_free()
	robots.clear()
	var mat:=ShaderMaterial.new()
	mat.shader=CrystalShader
	mat.set_shader_parameter("stencil",level_id!="flag")
	mat.set_shader_parameter("art_size",Vector2(float(state.stage.artWidth),float(state.stage.artDepth)))
	mat.set_shader_parameter("grid_count",Vector2(float(state.stage.gridX),float(state.stage.gridZ)))
	mm=MultiMesh.new()
	mm.transform_format=MultiMesh.TRANSFORM_3D
	mm.use_colors=true
	mm.mesh=_crystal()
	mm.instance_count=int(state.total)
	mm.custom_aabb=AABB(Vector3(-25,-2,-25),Vector3(50,22,55))
	grains.multimesh=mm
	grains.material_override=mat
	props.setup(float(state.stage.side))
	var sockets: Array=[]
	for x in [-5.2,-2.6,0.,2.6,5.2]:
		sockets.append(Vector2(x,float(state.stage.dockZ)))
	props.set_sockets(sockets)
	_settings(Store.get_settings())
	hud.speed=1
	hud.set_paused(false)
	hud.set_level(level_id)
	_frame_camera()
	_refresh()

func _pause(value:bool) -> void:
	paused=value
	if paused:
		_release_cursor()
		peek_pointer=-99; peek_dragging=false; queue_peek=0.0
	if is_instance_valid(capacity_overlay):capacity_overlay.visible=not paused and bool(state.get("stage",{}).get("capacityMode",false))
	fixed_credit=0.;frame_credit=0.

func _settings(s:Dictionary) -> void:
	dark=bool(s.get("dark",false))
	props.set_dark(dark)
	for r in robots.values():
		if r.has_method("set_dark"): r.set_dark(dark)

func _frame_camera(sync_actors:bool=true) -> void:
	if not state.has("stage"): return
	var vp:=get_viewport().get_visible_rect().size
	if vp.y<1 or vp.x<1:return
	var aspect:=vp.x/vp.y
	var head:=48. if vp.y<500 else 100.
	var capacity_mode:=bool(state.stage.get("capacityMode",false))
	if capacity_mode:
		var ui_k:=float(capacity_overlay.ui_density()) if is_instance_valid(capacity_overlay) else 1.
		head=maxf(head, maxf(64.,float(hud.tag_min_y))+106.*ui_k)
	var foot:=30.
	var usable:=maxf(.42,1.-(head+foot)/vp.y)
	var st:Dictionary=state.stage
	var u:=Vector3(0.,13.,9.3).normalized()
	var top:=maxf(float(st.side)/2.,maxf(6.,float(st.artDepth)/2.+2.2)+.85)*u.y+.82*u.z
	# Frame the original near tray rows, never the number of authored jobs.
	# Additional physical ranks continue below the viewport.
	var rack_depth:=5.25
	var bottom:float=(float(st.rackZ)+rack_depth)*u.y+.1
	var half_width:=maxf(maxf(8.35,maxf(6.5,float(st.artWidth)/2.+2.06)+1.05),(top+bottom)*.5*aspect/usable)
	# Keep navigation in the original metric; increase the projected art exactly once.
	if capacity_mode:
		var horizontal_min:=maxf(8.35,maxf(6.5,float(st.artWidth)/2.+2.06)+1.05)/1.20
		half_width=maxf(horizontal_min,(top+bottom)*.5*aspect/usable)
	else:half_width/=1.20
	# Keep both the artwork and all active bodies/nozzles visible on side passes.
	# Follow horizontally first. Widen only if simultaneous opposite passes demand it.
	var x_min:float=-float(st.artWidth)*.5-.12
	var x_max:float=-x_min
	for p in state.get("poses",[]):
		var body_x:float=float(p.x)
		x_min=minf(x_min,body_x-.82); x_max=maxf(x_max,body_x+.82)
		if p.has("mouthX"):
			var mx:float=float(p.mouthX)
			x_min=minf(x_min,mx-.34);x_max=maxf(x_max,mx+.34)
	var required:=maxf(half_width,(x_max-x_min)*.5+.10)
	# Outward follows continuous physical movement. After a robot leaves, release
	# excess framing gradually instead of snapping home in a single frame.
	if camera_half_width<=0.: camera_half_width=required
	camera_half_width=maxf(required,lerpf(camera_half_width,required,.12))
	half_width=camera_half_width
	var left_limit:=x_max+.10-half_width
	var right_limit:=x_min-.10+half_width
	var target:=clampf(0.,left_limit,right_limit)
	camera_pan=clampf(lerpf(camera_pan,target,.12),left_limit,right_limit)
	var pan:=camera_pan
	var half_height:=half_width/aspect
	var y_shift:float=(bottom-top)*.5+(foot-head)/vp.y*half_height
	var up:=Vector3(0.,u.z,-u.y)
	camera.size=2.*half_height
	# Clamp to actual queued bodies; don't scale the artwork down to fit a long queue.
	var last_z:float=float(st.rackZ)
	if queue_peek>0.:
		for p in state.get("poses",[]):
			if p.phase=="queue":last_z=maxf(last_z,float(p.z))
	queue_peek=clampf(queue_peek,0.,maxf(0.,(last_z-float(st.rackZ)-1.)*u.y))
	var focus:=Vector3(pan,0.,0.)-(y_shift+queue_peek)*up
	camera.position=45.*u+focus
	camera.look_at(focus,Vector3.UP)
	hud.set_level_tag_y(maxf(head,(1.-top/half_height-y_shift/half_height)*vp.y*.5-7.))
	if is_instance_valid(capacity_overlay):capacity_overlay.update_layout(state,colors,camera,maxf(64.,float(hud.tag_min_y)),dark,paused)
	# A peek/resize moves the view even with an idle physics kernel.
	if sync_actors and state.has("poses"):
		_sync_actor_render()

func _physics_process(dt:float) -> void:
	if kernel==null or paused:return
	var returning:=peek_pointer==-99 and queue_peek>0.
	if returning:
		queue_peek=move_toward(queue_peek,0.,dt*maxf(12.,queue_peek*9.))
	if not state.get("active",true):
		if returning:_frame_camera()
		return
	fixed_credit=minf(18.,fixed_credit+dt*90.*speed)
	var n:=floori(fixed_credit)
	if n<=0:return
	fixed_credit-=n
	kernel.advance_steps(n)
	# Mirror the original 28 ms physics snapshot cadence.
	frame_credit+=dt
	if frame_credit>=1./36.:
		frame_credit=fmod(frame_credit,1./36.)
		_refresh()

func _queue_in_frame(p:Dictionary, margin:float=0.) -> bool:
	var screen:=camera.unproject_position(Vector3(float(p.x),.25,float(p.z)))
	var vp:=get_viewport().get_visible_rect().size
	return screen.x>=-margin and screen.x<=vp.x+margin and screen.y>=-margin and screen.y<=vp.y+margin

func _refresh() -> void:
	state=JSON.parse_string(kernel.snapshot_json())
	_frame_camera(false)
	var bytes:PackedByteArray=kernel.transforms_bytes()
	mm.buffer=bytes.to_float32_array()
	# Native buffer packs only absorbed (status=2) grains out, preserving visible draw order.
	mm.visible_instance_count=int(state.get("visibleCount",state.count))
	_sync_actor_render()
	var free:int=state.slots.count(null)
	if free>hud.free_slots: hud.feedback("done")
	hud.set_free_slots(free,bool(state.cleared))
	if state.cleared and not completed:
		completed=true
		level_completed.emit(level_id)

func _queue_can_render(p:Dictionary) -> bool:
	# The parked rig + tray have been bounded in their fixed queue pose:
	# world y in [-.25,1.35], z relative to queue center in [-1.6,+1.6].
	# Orthographic camera looks from +Y,+Z, so this is a conservative projected top.
	# Sun rays travel (+4.7,-9.8,+4.2); shadows never climb the screen, and to
	# the lowest receiver (floor -.194) can extend <.67 along +Z.
	# Keep additional screen-space padding for filtering and antialiasing.
	var x:=float(p.x)
	var z:=float(p.z)
	var h:=get_viewport().get_visible_rect().size.y
	var ymin:=camera.unproject_position(Vector3(x,1.35,z-1.6)).y
	var ymax:=camera.unproject_position(Vector3(x,-.25,z+2.3)).y
	return ymin<=h+16. and ymax>=-16.

func _sync_actor_render() -> void:
	# Keep the existing warm margin for quick scrolling, but deactivate draw
	# and shadow submissions for queued meshes proved outside the frame.
	# Never cull an active, docking, transferring or exiting robot here.
	var queue_hidden:Dictionary={}
	var draw_hidden:Dictionary={}
	if bool(state.stage.get("capacityMode",false)):
		for p in state.poses:
			if p.phase!="queue":continue
			if not _queue_can_render(p):
				draw_hidden[int(p.id)]=true
				if not _queue_in_frame(p,120.):queue_hidden[int(p.id)]=true
	var trays:Array=[]
	for original in state.trays:
		if queue_hidden.has(int(original.id)):continue
		var t:Dictionary=original.duplicate()
		t.color=colors[int(t.color)]
		t["renderVisible"]=not draw_hidden.has(int(t.id))
		trays.append(t)
	props.set_trays(trays)
	var seen:Dictionary={}
	for p in state.poses:
		var id:=int(p.id)
		if queue_hidden.has(id):continue
		seen[id]=true
		if not robots.has(id):
			var r=VacuumScene.instantiate()
			add_child(r);robots[id]=r
			if r.has_method("set_dark"):r.set_dark(dark)
		p["isFlag"]=level_id=="flag"
		p["clock"]=float(state.get("renderTick",state.tick))/90.
		robots[id].set_state(p,colors[int(p.color)])
		robots[id].visible=not draw_hidden.has(id)
	for id in robots.keys():
		if not seen.has(id):
			robots[id].queue_free()
			robots.erase(id)

func dispatch_robot(id:int) -> bool:
	if kernel==null or paused:return false
	if not kernel.dispatch_robot(id):
		for p in state.get("poses",[]):
			if int(p.id)==id and p.has("dispatchStatus") and hud.has_method("show_dispatch_status"):
				hud.show_dispatch_status(str(p.dispatchStatus))
				break
		return false
	hud.feedback("tap")
	_refresh()
	return true

func _rack_starts_at() -> float:
	var first_y:=INF
	for p in state.get("poses",[]):
		if p.phase=="queue" and int(p.rank)==0:
			first_y=minf(first_y,camera.unproject_position(Vector3(float(p.x),.25,float(p.z))).y)
	return first_y-32.

func _peek_motion(pos:Vector2) -> void:
	var dy:=peek_origin.y-pos.y
	if not peek_dragging and absf(dy)>=9.:peek_dragging=true
	if peek_dragging:
		queue_peek=maxf(0.,peek_start_offset+dy*camera.size/maxf(1.,get_viewport().get_visible_rect().size.y))
		_frame_camera()
	get_viewport().set_input_as_handled()

func _dispatch_at(screen_position:Vector2) -> bool:
	# Capacity badges are a second manual hit region for the same ready queue job.
	if is_instance_valid(capacity_overlay) and capacity_overlay.visible:
		var badge_id:int=capacity_overlay.queue_pick(screen_position)
		if badge_id>=0:
			if dispatch_robot(badge_id):get_viewport().set_input_as_handled()
			return true
	# Hit test queue in viewport pixels, as the mobile HTML overlay did.
	var best=-1
	var score:=INF
	for p in state.get("poses",[]):
		if p.phase!="queue" or int(p.rank)!=0:continue
		if bool(state.get("stage",{}).get("capacityMode",false)) and not _queue_in_frame(p):continue
		var point:=Vector3(float(p.x),.25,float(p.z))
		var screen:=camera.unproject_position(point)
		var unit:float=camera.unproject_position(point+Vector3.RIGHT).distance_to(screen)
		var delta:Vector2=(screen_position-screen)/maxf(1.,unit)
		if absf(delta.x)>1.38 or absf(delta.y)>1.01:continue
		if delta.length_squared()<score:
			score=delta.length_squared();best=int(p.id)
	if best>=0:
		if dispatch_robot(best):get_viewport().set_input_as_handled()
		return true
	return false

func _unhandled_input(event:InputEvent) -> void:
	if paused or kernel==null:return
	if event.device==InputEvent.DEVICE_ID_EMULATION:return
	var is_capacity:=bool(state.get("stage",{}).get("capacityMode",false))
	var finger: int = -1
	if event is InputEventScreenTouch:
		finger=event.index
		if not event.pressed:
			if is_capacity and peek_pointer==finger:
				if not peek_dragging:_dispatch_at(peek_origin)
				peek_pointer=-99; peek_dragging=false
				get_viewport().set_input_as_handled()
				return
			if finger==pointer:_release_cursor()
			return
	elif event is InputEventMouseButton:
		if event.button_index==MOUSE_BUTTON_MIDDLE and event.pressed:
			_point_cursor(event.position,true)
			return
		if event.button_index!=MOUSE_BUTTON_LEFT:return
		if not event.pressed:
			if is_capacity and peek_pointer==finger:
				if not peek_dragging:_dispatch_at(peek_origin)
				peek_pointer=-99; peek_dragging=false
				get_viewport().set_input_as_handled()
				return
			if pointer==finger:_release_cursor()
			return
	elif event is InputEventScreenDrag:
		if peek_pointer==event.index:_peek_motion(event.position)
		elif event.index==pointer:_point_cursor(event.position,false)
		return
	elif event is InputEventMouseMotion:
		if peek_pointer==-1:_peek_motion(event.position)
		elif pointer==-1:_point_cursor(event.position,false)
		return
	else:return
	if bool(state.get("stage",{}).get("capacityMode",false)) and not get_viewport().get_visible_rect().has_point(event.position):return
	if is_capacity and event.position.y>=_rack_starts_at():
		if peek_pointer!=-99:return
		peek_pointer=finger
		peek_origin=event.position
		peek_start_offset=queue_peek
		peek_dragging=false
		get_viewport().set_input_as_handled()
		return
	if _dispatch_at(event.position):return
	if bool(state.get("stage",{}).get("capacityMode",false)):return
	if pointer==-99:
		pointer=finger
		_point_cursor(event.position,false)

func _release_cursor()->void:
	if kernel!=null:kernel.set_cursor(0.,0.,false,false)
	pointer=-99
	cursor.hide()

func _point_cursor(screen:Vector2,paint:bool)->void:
	if bool(state.get("stage",{}).get("capacityMode",false)):return
	var point=Plane(Vector3.UP,0.).intersects_ray(camera.project_ray_origin(screen),camera.project_ray_normal(screen))
	if point==null:return
	kernel.set_cursor(point.x,point.z,true,paint)
	state["active"]=true
	if paint:return
	cursor.position=screen
	var unit:=camera.unproject_position(point+Vector3.RIGHT).distance_to(screen)
	var pts:=PackedVector2Array()
	for i in 48:
		var a:=TAU*i/48.
		pts.append(Vector2(cos(a)*unit*.59,sin(a)*unit*.48))
	cursor.points=pts
	cursor.show()

func _crystal()->ArrayMesh:
	var top:=Vector3(.09,1,.04)
	var bottom:=Vector3(-.12,-.98,.09)
	var ring: Array[Vector3]=[Vector3(.98,.14,.12),Vector3(.17,-.09,1),Vector3(-1,.12,-.08),Vector3(-.09,-.17,-.95)]
	var out:=SurfaceTool.new()
	out.begin(Mesh.PRIMITIVE_TRIANGLES)
	for i in 4:
		var b:=ring[i]
		var c:=ring[(i+1)%4]
		var bc:=_mid(b,c)
		for a:Vector3 in [top,bottom]:
			var ab:=_mid(a,b);var ac:=_mid(a,c)
			_face(out,a,ab,ac);_face(out,b,bc,ab);_face(out,c,ac,bc);_face(out,ab,bc,ac)
	# This underlayer belongs to THIS physical grain, not to the underlying illustration.
	# Pass an exact grid corner to the vertex shader. Non-resting grains have no underlayer.
	for corner in [Vector2(0,0),Vector2(0,1),Vector2(1,1),Vector2(0,0),Vector2(1,1),Vector2(1,0)]:
		out.set_uv(corner+Vector2(2,0));out.set_normal(Vector3.UP);out.add_vertex(Vector3(corner.x-.5,0,corner.y-.5))
	return out.commit()
func _mid(a:Vector3,b:Vector3)->Vector3:
	var t:=(a+b).normalized()
	return Vector3(t.x*(.92+.12*sin(17*t.x)),t.y*(.92+.12*sin(17*t.y+8)),t.z*(.92+.12*sin(17*t.z+16)))
func _face(out:SurfaceTool,a:Vector3,b:Vector3,c:Vector3)->void:
	var n:=(b-a).cross(c-a).normalized()
	if n.dot(a)<0.:
		_face(out,a,c,b);return
	for p in [a,c,b]:
		out.set_uv(Vector2.ZERO);out.set_normal(n)
		out.add_vertex(p)
