extends Node3D
## Geometry is baked from original vacuum.glb in bind coordinates, by pivot/material.
const PARTS = preload("res://models/vehicle_parts.glb")
const HOSE = preload("res://models/Hose.gdshader")
static var hose_mesh: ArrayMesh
static var air_mesh:ArrayMesh
static var baked_surfaces:Dictionary={}
var air:MeshInstance3D
var air_mat:ShaderMaterial
var _flag_paint:=false
var chassis: Node3D
var nozzle: Node3D
var pivots: Array = []
var body_mat:ShaderMaterial
# Two logical enamel channels share one material after batching (model_probe).
var paint:Array=[]
var _finishes: Array[ShaderMaterial]=[]
const ACTOR=preload("res://models/ActorBatched.gdshader")
const DEPTH=preload("res://models/workshop_depth.png")
const FINISHES=preload("res://models/finishes.gd")
var cable_mat: ShaderMaterial
var cable:MeshInstance3D
var _ready_model := false
var _previous:Dictionary
const VISUAL_KEYS=["x","z","yaw","leftRoll","rightRoll","headAngle","headReach","lift","mouthX","mouthY","mouthZ","mouthYaw","pitch","color","isFlag","flow"]
var _last_tint := Color(-1,-1,-1)
var _pending: Dictionary
var _pending_col := Color.ORANGE
func _ready():
	var parts := PARTS.instantiate()
	add_child(parts)
	chassis=Node3D.new()
	add_child(chassis)
	body_mat=ShaderMaterial.new()
	body_mat.shader=ACTOR
	_finishes.append(body_mat)
	paint=[[body_mat,false],[body_mat,true]]
	for m in parts.find_children("*","MeshInstance3D",true,false):
		var tr: Transform3D = m.transform
		var nm := String(m.name)
		if nm=="Nozzle":
			nozzle=m
			m.reparent(self,false)
		else:
			m.reparent(chassis,false)
			m.transform=tr
			if nm.begins_with("Axle_"):
				pivots.append([m,tr,signf(tr.origin.x)])
		var original:Mesh=m.mesh
		var shared_id:=original.get_instance_id()
		if not baked_surfaces.has(shared_id):
			baked_surfaces[shared_id]=_merge_finishes(original)
		m.mesh=baked_surfaces[shared_id]
		m.material_override=body_mat
	parts.queue_free()
	cable_mat=ShaderMaterial.new()
	cable_mat.shader=HOSE
	var rubber:Array=FINISHES.DATA["flexible graphite rubber"]
	cable_mat.set_shader_parameter("pigment",Vector3(rubber[0],rubber[1],rubber[2]));cable_mat.set_shader_parameter("rough",rubber[3]);cable_mat.set_shader_parameter("metal",rubber[4]);_finishes.append(cable_mat)
	cable=MeshInstance3D.new()
	if hose_mesh==null: hose_mesh=_make_hose()
	cable.mesh=hose_mesh
	cable.material_override=cable_mat
	cable.custom_aabb=AABB(Vector3(-3,-.25,-3),Vector3(6,2.1,6))
	add_child(cable)
	air=MeshInstance3D.new()
	if air_mesh==null: air_mesh=_make_air()
	air.mesh=air_mesh
	air_mat=ShaderMaterial.new();air_mat.shader=preload("res://models/Airflow.gdshader")
	air.material_override=air_mat;air.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	air.custom_aabb=AABB(Vector3(-3,-.25,-3),Vector3(6,2.,6));air.visible=false
	add_child(air)
	_ready_model=true
	set_state(_pending,_pending_col)
# Merge only material draw groups of one original rigid pivot. Preserve the
# full source triangles AND every imported LOD index sequence, not just LOD0.
# Two flat custom channels carry the same prior material parameters.
static func _merge_finishes(mesh:Mesh) -> ArrayMesh:
	var result:=_merge_group(mesh,true)
	if mesh is ArrayMesh and mesh.shadow_mesh!=null:
		result.shadow_mesh=_merge_group(mesh.shadow_mesh,false)
	return result

static func _offset_indices(indices:PackedInt32Array,off:int)->PackedInt32Array:
	var shifted:=indices.duplicate()
	for i in shifted.size():shifted[i]+=off
	return shifted

static func _lod_indices(mesh:Mesh,surface:int,offset:int,base:PackedInt32Array)->Dictionary:
	# The RenderingServer's serialized surface retains its exact imported LOD
	# edge_length and packed index data. ArrayMesh has no surface_get_lods().
	var d:=RenderingServer.mesh_get_surface(mesh.get_rid(),surface)
	var stride:=int(d.index_data.size()/maxi(1,int(d.index_count)))
	assert(stride==2 or stride==4)
	var levels:Dictionary={}
	for l in d.get("lods",[]):
		var raw:PackedByteArray=l.index_data
		var arr:=PackedInt32Array()
		arr.resize(raw.size()/stride)
		for j in arr.size():
			arr[j]=offset+(raw.decode_u16(j*stride) if stride==2 else raw.decode_u32(j*stride))
		levels[float(l.edge_length)]=arr
	var ends:=levels.keys()
	ends.sort()
	return {"base":base,"levels":levels,"ends":ends}

static func _merge_group(mesh:Mesh,finishes:bool) -> ArrayMesh:
	var verts:=PackedVector3Array()
	var norms:=PackedVector3Array()
	var finish:=PackedFloat32Array()
	var spec:=PackedFloat32Array()
	var tris:=PackedInt32Array()
	var records:Array=[]
	var cuts:Dictionary={}
	for surface in mesh.get_surface_count():
		var a:=mesh.surface_get_arrays(surface)
		var v:PackedVector3Array
		if a[Mesh.ARRAY_VERTEX]!=null:
			v=a[Mesh.ARRAY_VERTEX]
		else:
			# Godot 4.7's compressed position-only shadow surfaces expose their
			# packed data but omit ARRAY_VERTEX from surface_get_arrays().
			# Read exactly those normalized uint16 positions and source AABB.
			var raw:=RenderingServer.mesh_get_surface(mesh.get_rid(),surface)
			var bytes:PackedByteArray=raw.vertex_data
			assert(not finishes and raw.vertex_count>0)
			var stride:=int(bytes.size()/raw.vertex_count)
			var bounds:AABB=raw.aabb
			v.resize(raw.vertex_count)
			if bool(int(raw.format)&Mesh.ARRAY_FLAG_COMPRESS_ATTRIBUTES):
				assert(stride==8)
				for k in v.size():
					var at:=k*stride
					var normalized:=Vector3(bytes.decode_u16(at),bytes.decode_u16(at+2),bytes.decode_u16(at+4))/65535.
					v[k]=bounds.position+normalized*bounds.size
			else:
				assert(stride==12)
				for k in v.size():
					var at:=k*stride
					v[k]=Vector3(bytes.decode_float(at),bytes.decode_float(at+4),bytes.decode_float(at+8))
		var idx:PackedInt32Array=a[Mesh.ARRAY_INDEX]
		var offset:=verts.size()
		verts.append_array(v)
		if finishes:
			var normal:PackedVector3Array=a[Mesh.ARRAY_NORMAL]
			norms.append_array(normal)
			var mat:Material=mesh.surface_get_material(surface)
			var key:=mat.resource_name.to_lower().replace("_"," ") if mat else ""
			var prop:Array=FINISHES.DATA.get(key,[.04,.04,.045,.58,.02])
			var kind:=2. if key.contains("signal red") else (1. if key.contains("vermilion") else 0.)
			for j in v.size():
				finish.append(prop[0]);finish.append(prop[1]);finish.append(prop[2]);finish.append(prop[3])
				spec.append(prop[4]);spec.append(kind)
		var base:=_offset_indices(idx,offset)
		tris.append_array(base)
		var record:=_lod_indices(mesh,surface,offset,base)
		records.append(record)
		for k in record.ends:cuts[k]=true
	# A merged LOD at each original transition carries precisely the index
	# level that each original draw group selected at that transition.
	var lods:Dictionary={}
	var distances:=cuts.keys()
	distances.sort()
	for distance in distances:
		var gathered:=PackedInt32Array()
		for record in records:
			var selected:PackedInt32Array=record.base
			for edge in record.ends:
				if edge>distance:break
				selected=record.levels[edge]
			gathered.append_array(selected)
		lods[distance]=gathered
	var arrays:=[]
	arrays.resize(Mesh.ARRAY_MAX)
	arrays[Mesh.ARRAY_VERTEX]=verts;arrays[Mesh.ARRAY_INDEX]=tris
	var flags:=0
	if finishes:
		arrays[Mesh.ARRAY_NORMAL]=norms
		arrays[Mesh.ARRAY_CUSTOM0]=finish;arrays[Mesh.ARRAY_CUSTOM1]=spec
		flags=(Mesh.ARRAY_CUSTOM_RGBA_FLOAT<<Mesh.ARRAY_FORMAT_CUSTOM0_SHIFT)|(Mesh.ARRAY_CUSTOM_RG_FLOAT<<Mesh.ARRAY_FORMAT_CUSTOM1_SHIFT)
	var result:=ArrayMesh.new()
	result.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES,arrays,[],lods,flags)
	return result

static func _make_hose() -> ArrayMesh:
	# Two Beziers deformed by GPU; 28 corrugations, 6 samples per crest.
	const RINGS:=168
	const SIDES:=12
	var pts:=PackedVector3Array()
	var ns:=PackedVector3Array()
	var uvs:=PackedVector2Array()
	var idx:=PackedInt32Array()
	for i in RINGS+1:
		for j in SIDES:
			var a:=TAU*j/SIDES
			var n:=Vector3(cos(a),0,sin(a))
			pts.append(n); ns.append(n); uvs.append(Vector2(float(j)/SIDES,float(i)/RINGS))
			if i<RINGS:
				var p:=i*SIDES+j
				var q:=i*SIDES+(j+1)%SIDES
				idx.append_array(PackedInt32Array([p,p+SIDES,q,q,p+SIDES,q+SIDES]))
	var arrays:=[]
	arrays.resize(Mesh.ARRAY_MAX)
	arrays[Mesh.ARRAY_VERTEX]=pts; arrays[Mesh.ARRAY_NORMAL]=ns; arrays[Mesh.ARRAY_TEX_UV]=uvs; arrays[Mesh.ARRAY_INDEX]=idx
	var out:=ArrayMesh.new()
	out.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES,arrays)
	return out
func set_state(p: Dictionary,tint: Color=Color("f17930")):
	if not _ready_model:
		_pending=p.duplicate(); _pending_col=tint
		return
	# The queue normally remains still: do not resend ~20 GPU parameters per robot per snapshot.
	if _previous.size()>0 and tint==_last_tint:
		var changed:=false
		for k in VISUAL_KEYS:
			if p.get(k)!=_previous.get(k):
				changed=true;break
		if not changed:
			if air.visible:air_mat.set_shader_parameter("clock",float(p.get("clock",0.)))
			return
	_previous=p
	var x:=float(p.get("x",0.))
	var z:=float(p.get("z",0.))
	var yaw:=float(p.get("yaw",0.))
	var boom:=float(p.get("headAngle",0.))
	var myaw:=float(p.get("mouthYaw",yaw+boom))
	var pitch:=float(p.get("pitch",PI/3.))
	var reach:=float(p.get("headReach",1.3))
	position=Vector3(x,float(p.get("lift",0.)),z)
	var base:=Basis(Vector3.UP,yaw)
	chassis.transform=Transform3D(base.scaled(Vector3.ONE*.45),Vector3.ZERO)
	for w in pivots:
		var roll:=float(p.get("leftRoll" if w[2]<0 else "rightRoll",0.))
		w[0].transform=w[1]*Transform3D(Basis(Vector3.UP,roll*w[2]),Vector3.ZERO)
	var mb:=Basis(Vector3.UP,myaw)*Basis(Vector3.RIGHT,pitch)
	var mouth:=Vector3(float(p.get("mouthX",x+sin(myaw)*reach*.9))-x,float(p.get("mouthY",.243)),float(p.get("mouthZ",z+cos(myaw)*reach*.9))-z)
	var np:=mouth-mb.z*(.495*.45)
	nozzle.transform=Transform3D(mb.scaled(Vector3.ONE*.45),np)
	var fw:=base.z
	var aim:=Vector3(sin(yaw+boom),0,cos(yaw+boom))
	var start:=fw*(.671*.9)+Vector3.UP*(.406*.9)
	var end:=np+mb.z*(.025*.45)
	var crest:=start.lerp(end,.52)+fw*(.15*.9)
	crest.y=.9*(.87+.12*(reach-1.12)+.11*absf(sin(boom)))
	var values:=[start,start+fw*(.34*.9),crest-aim*(.22*.9),crest,crest+aim*(.22*.9),end-mb.z*(.27*.9),end]
	var bounds:=AABB(values[0],Vector3.ZERO)
	for i in 7:
		cable_mat.set_shader_parameter(["a","b","c","d","e","f","g"][i],values[i])
		bounds=bounds.expand(values[i])
	# Each cubic Bezier is enclosed by the convex hull of its control points.
	# Hose shader radius <= .45*(.142+.039) = .08145. Pad above that maximum.
	cable.custom_aabb=bounds.grow(.09)
	cable_mat.set_shader_parameter("cable_length",start.distance_to(crest)+crest.distance_to(end))
	cable_mat.set_shader_parameter("left_side",base.x)
	var flow:=float(p.get("flow",0.))
	air.visible=flow>.001
	if air.visible:
		air_mat.set_shader_parameter("strength",flow);air_mat.set_shader_parameter("pitch",pitch)
		air_mat.set_shader_parameter("direction",Vector2(sin(myaw),cos(myaw)))
		air_mat.set_shader_parameter("nozzle",mouth)
		air_mat.set_shader_parameter("clock",float(p.get("clock",0.)))
	var is_flag:=bool(p.get("isFlag",false))
	if tint!=_last_tint or _flag_paint!=is_flag:
		_flag_paint=is_flag
		_last_tint=tint
		for signal_red in [false,true]:
			var linear_color:=Vector3(pow(tint.r,2.2),pow(tint.g,2.2),pow(tint.b,2.2))
			linear_color=Vector3.ONE*.07+linear_color*.9 if signal_red else linear_color.max(Vector3.ONE*.004)
			if is_flag:
				var pid:=int(p.get("color",0))
				if pid==0: linear_color=Vector3(.039,.30,.69) if signal_red else Vector3(.019,.145,.42)
				elif pid==1: linear_color=Vector3(.95,.63,.027) if signal_red else Vector3(.79,.38,.013)
				else:
					var f:Array=FINISHES.DATA["signal red" if signal_red else "vermilion enamel"]
					linear_color=Vector3(f[0],f[1],f[2])
			body_mat.set_shader_parameter("signal_pigment" if signal_red else "enamel_pigment",linear_color)
func set_workshop(night:bool):
	for mat in _finishes:
		mat.set_shader_parameter("dark_level",1. if night else 0.)
		mat.set_shader_parameter("workshop_mode",true)
		mat.set_shader_parameter("baked_depth",DEPTH)
		mat.set_shader_parameter("eye_dir",Vector3(1.,1.8,6.).normalized())
		mat.set_shader_parameter("sun_dir",Vector3(-3.8,7.6,4.2).normalized())
static func _make_air()->ArrayMesh:
	var pts:=PackedVector3Array()
	var uv:=PackedVector2Array()
	var ix:=PackedInt32Array()
	for lane in 38:
		var base:=pts.size()
		for j in 11:
			for i in 2:
				pts.append(Vector3(lane,i*2-1,0));uv.append(Vector2(0,j/10.))
			if j:
				var k:=base+j*2
				ix.append_array(PackedInt32Array([k-2,k-1,k,k,k-1,k+1]))
	var arr:=[]
	arr.resize(Mesh.ARRAY_MAX);arr[Mesh.ARRAY_VERTEX]=pts;arr[Mesh.ARRAY_TEX_UV]=uv;arr[Mesh.ARRAY_INDEX]=ix
	var mesh:=ArrayMesh.new();mesh.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES,arr)
	return mesh