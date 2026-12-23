extends Node3D
const PARTS=preload("res://models/workshop_parts.glb")
const VEHICLE=preload("res://models/Vacuum.tscn")
const SURFACE=preload("res://models/Workshop.gdshader")
const DEPTH=preload("res://models/workshop_depth.png")
const DEFAULT_ART=preload("res://models/fox_stencil.png")
var art: Texture2D=DEFAULT_ART
var night:=false
var orbit:=0.
var _materials: Array[ShaderMaterial]=[]
var _picture: ShaderMaterial
var _camera: Camera3D
var _vacuum:Node3D
var _sun: DirectionalLight3D
var _env: Environment
func _ready():
	var parts:=PARTS.instantiate()
	add_child(parts)
	var keys:=["Furniture","Room_Floor","Rolled_Rug","Art","Leaves","Wall"]
	for m in parts.find_children("*","MeshInstance3D",true,false):
		var k:=keys.find(String(m.name))
		if k<0: continue
		var mat:=ShaderMaterial.new()
		mat.shader=SURFACE
		mat.set_shader_parameter("baked_depth",DEPTH)
		mat.set_shader_parameter("kind",k)
		if k==3:
			_picture=mat
			mat.set_shader_parameter("picture",art)
		m.material_override=mat
		_materials.append(mat)
	var env_node:=WorldEnvironment.new()
	_env=Environment.new()
	_env.background_mode=Environment.BG_COLOR
	_env.background_color=Color("f5e8d1")
	_env.ambient_light_source=Environment.AMBIENT_SOURCE_COLOR
	_env.ambient_light_color=Color.WHITE
	_env.tonemap_mode=Environment.TONE_MAPPER_LINEAR
	env_node.environment=_env
	add_child(env_node)
	_sun=DirectionalLight3D.new()
	add_child(_sun)
	_sun.position=Vector3(-3.8,7.6,4.2)
	_sun.look_at(Vector3.ZERO,Vector3.UP)
	_sun.shadow_enabled=false # Authored room and stationary robot are in the baked depth map.
	_sun.directional_shadow_mode=DirectionalLight3D.SHADOW_ORTHOGONAL
	_sun.directional_shadow_max_distance=24.
	_sun.shadow_bias=.035
	_camera=Camera3D.new()
	_camera.projection=Camera3D.PROJECTION_ORTHOGONAL
	_camera.keep_aspect=Camera3D.KEEP_WIDTH
	_camera.size=4.98
	_camera.far=32.
	add_child(_camera)
	_camera.current=true
	var enlargement:=Node3D.new()
	add_child(enlargement)
	enlargement.scale=Vector3.ONE*1.19
	enlargement.position=Vector3(1.09,0,1.05)*(1.-1.19)
	var vac:=VEHICLE.instantiate()
	enlargement.add_child(vac)
	_vacuum=vac
	var yaw:=-.92
	var boom:=-.25
	var r:=1.48
	vac.set_state({"x":1.1,"z":1.05,"yaw":yaw,"headAngle":boom,"headReach":r,"mouthYaw":yaw+boom,"mouthX":1.1+sin(yaw+boom)*r*.9,"mouthY":.235,"mouthZ":1.05+cos(yaw+boom)*r*.9,"pitch":.76},Color("ff7e30"))
	get_viewport().size_changed.connect(_refresh)
	_refresh(); set_dark(night)
func _refresh():
	if not is_instance_valid(_camera): return
	var vp:=get_viewport().get_visible_rect().size
	var cy:=.73*2.49*vp.y/maxf(1.,vp.x)
	_camera.position=Vector3(orbit,cy+2.55,9.)
	_camera.look_at(Vector3(0,cy,0),Vector3.UP)
func set_orbit(value:float):
	orbit=clampf(value,-1.2,1.2)
	_refresh()
func set_dark(on:bool):
	night=on
	if is_instance_valid(_vacuum): _vacuum.set_workshop(on)
	for m in _materials: m.set_shader_parameter("night",1. if on else 0.)
	if _env!=null:
		_env.ambient_light_energy=.18 if on else .76
		_env.ambient_light_color=Color("bac6d8") if on else Color.WHITE
		_env.background_color=Color("514c45") if on else Color("f5e8d1")
	if is_instance_valid(_sun):
		_sun.light_energy=.24 if on else 1.05
		_sun.light_color=Color("c4d2ec") if on else Color("ffeddb")
func set_art(texture:Texture2D):
	art=texture if texture!=null else DEFAULT_ART
	if _picture: _picture.set_shader_parameter("picture",art)
