extends Node3D
## Board and sockets share opaque geometry, tray geometry/material instances stay pooled.
const FLOOR=preload("res://models/StageFloor.gdshader")
const SHAPE=preload("res://models/StageShape.gdshader")
var _side:=16.
var _dark:=false
var _floor_mat:ShaderMaterial
var _board:MeshInstance3D
var _board_mat:ShaderMaterial
var _socket:Mesh
var _dish:Mesh
var _sockets:Array[MeshInstance3D]=[]
var _trays:Array[MeshInstance3D]=[]
var _tray_previous:Array[Dictionary]=[]
var _socket_mat:ShaderMaterial
var _points:Array
var _items:Array
var _built:=false
func _ready():
	var floor_node:=MeshInstance3D.new()
	var floor_mesh:=PlaneMesh.new()
	floor_mesh.size=Vector2(256,256)
	floor_node.mesh=floor_mesh
	_floor_mat=ShaderMaterial.new(); _floor_mat.shader=FLOOR
	floor_node.material_override=_floor_mat
	floor_node.position.y=-.194
	floor_node.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(floor_node)
	_board=MeshInstance3D.new(); _board_mat=_material(Color.WHITE); _board.material_override=_board_mat; add_child(_board)
	_socket=_mesh([[1.04,1.10,.22,-.19,.66],[1.12,1.18,.25,-.11,.82],[1.12,1.18,.25,-.045,.90],[1.07,1.13,.23,-.025,1.0],[.96,1.02,.16,-.05,.975]])
	_socket_mat=_material(Color(.991,.986,.969))
	_dish=_mesh([[.81,.91,.19,-.042,.56],[.91,1.,.24,0.,.68],[.91,1.,.24,.18,.78],[.88,.97,.22,.215,1.10],[.78,.86,.16,.215,1.19],[.71,.79,.13,.115,.85],[.67,.75,.11,.105,1.]],true)
	_built=true;setup(_side);set_dark(_dark);set_sockets(_points);set_trays(_items)
func _material(c:Color)->ShaderMaterial:
	var mat:=ShaderMaterial.new()
	mat.shader=SHAPE
	mat.set_shader_parameter("tint",c)
	return mat
func setup(side:float):
	if _built and _board.mesh!=null and is_equal_approx(side,_side):return
	_side=side
	if not _built:return
	var h:=side/2.
	_board.mesh=_mesh([[h-.035,h-.035,.19,-.19,.67],[h,h,.21,-.14,.79],[h,h,.21,-.042,.91],[h-.055,h-.055,.18,0,1.02],[h-.16,h-.16,.14,0,1.]])
	_smooth_contact_shadow(_board)
# Shadow-only twins share the exact render mesh and material. A small vertical
# separation avoids bevel self-shadow acne without changing the global light,
# receiving shadows, visible geometry, or the number of submitted shadow meshes.
static func _smooth_contact_shadow(m:MeshInstance3D)->void:
	m.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	var proxy:=m.get_node_or_null("ContactShadow") as MeshInstance3D
	if proxy==null:
		proxy=MeshInstance3D.new()
		proxy.name="ContactShadow"
		proxy.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_SHADOWS_ONLY
		proxy.position.y=-.06
		m.add_child(proxy)
	proxy.mesh=m.mesh
	proxy.material_override=m.material_override
func set_dark(on:bool):
	_dark=on
	if not _built:return
	_floor_mat.set_shader_parameter("night",on)
	_board_mat.set_shader_parameter("tint",Color(.66,.59,.49) if on else Color(.86,.80,.69))
func set_sockets(points:Array):
	_points=points
	if not _built:return
	for i in maxi(points.size(),_sockets.size()):
		if i>=points.size():
			_sockets[i].hide();continue
		if i>=_sockets.size():
			var n:=MeshInstance3D.new();n.mesh=_socket;n.material_override=_socket_mat;add_child(n);_smooth_contact_shadow(n);_sockets.append(n)
		var point:Vector2=points[i]
		_sockets[i].position=Vector3(point.x,0,point.y);_sockets[i].show()
func set_trays(items:Array):
	_items=items
	if not _built:return
	for i in maxi(items.size(),_trays.size()):
		if i>=items.size():
			_trays[i].hide();continue
		var t:Dictionary=items[i]
		var alpha:=float(t.get("alpha",1.))
		if i>=_trays.size():
			var n:=MeshInstance3D.new();n.mesh=_dish;n.material_override=_material(Color.WHITE);add_child(n);_smooth_contact_shadow(n);_trays.append(n)
			_tray_previous.append({})
		var m:=_trays[i]
		var draw_visible:=alpha>.007 and bool(t.get("renderVisible",true))
		if _tray_previous[i]==t and m.visible==draw_visible:continue
		_tray_previous[i]=t
		m.visible=draw_visible
		if not m.visible:continue
		var c:Color=t.get("color",Color.WHITE)
		(m.material_override as ShaderMaterial).set_shader_parameter("tint",Color(.105+.865*c.r,.105+.865*c.g,.105+.865*c.b))
		m.position=Vector3(t.get("x",0.),t.get("baseY",t.get("y",0.)),t.get("z",0.))
		m.scale=Vector3(.94+.06*alpha,1.,.94+.06*alpha)
		# Compatibility renderer uses separate alpha shader only for an exiting tray.
		var mat:=m.material_override as ShaderMaterial
		var shader:Shader=preload("res://models/StageFade.gdshader") if alpha<.999 else SHAPE
		if mat.shader!=shader:
			mat.shader=shader
			mat.set_shader_parameter("tint",Color(.105+.865*c.r,.105+.865*c.g,.105+.865*c.b))
		if alpha<.999: mat.set_shader_parameter("opacity",alpha)
static func _mesh(rings:Array,ramp:bool=false)->ArrayMesh:
	var pts:=PackedVector3Array()
	var colors:=PackedColorArray()
	var triangles:=PackedInt32Array()
	for ring in rings:
		for j in 24:
			var corner:=floori(j/6.)
			var a:=(corner+(j%6)/5.)*PI/2.
			var signs:Vector2=[Vector2(1,1),Vector2(-1,1),Vector2(-1,-1),Vector2(1,-1)][corner]
			var x:=signs.x*(float(ring[0])-float(ring[2]))+float(ring[2])*cos(a)
			var z:=signs.y*(float(ring[1])-float(ring[2]))+float(ring[2])*sin(a)
			var y:=float(ring[3])
			if ramp and z<-.64 and absf(x)<.66:y=minf(y,.075)
			pts.append(Vector3(x,y,z));colors.append(Color(float(ring[4])/1.3,1,1))
	for k in range(1,rings.size()):
		for i in 24:
			var j:=(i+1)%24
			triangles.append_array(PackedInt32Array([(k-1)*24+i,k*24+j,k*24+i,(k-1)*24+i,(k-1)*24+j,k*24+j]))
	var last=rings.back()
	var center:=pts.size()
	var top:=center-24
	pts.append(Vector3(0,float(last[3]),0));colors.append(Color(float(last[4])/1.3,1,1))
	for i in 24:triangles.append_array(PackedInt32Array([center,top+(i+1)%24,top+i]))
	var arrays:=[]
	arrays.resize(Mesh.ARRAY_MAX)
	var norms:=PackedVector3Array()
	norms.resize(pts.size())
	for t in range(0,triangles.size(),3):
		var a:=triangles[t];var b:=triangles[t+1];var c:=triangles[t+2]
		var normal:Vector3=(pts[c]-pts[a]).cross(pts[b]-pts[a])
		for id in [a,b,c]:norms[id]+=normal
	for i in norms.size():
		norms[i]=norms[i].normalized() if norms[i].length_squared()>1e-8 else Vector3.UP
	arrays[Mesh.ARRAY_NORMAL]=norms
	arrays[Mesh.ARRAY_VERTEX]=pts;arrays[Mesh.ARRAY_COLOR]=colors;arrays[Mesh.ARRAY_INDEX]=triangles
	var mesh:=ArrayMesh.new();mesh.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES,arrays)
	return mesh
