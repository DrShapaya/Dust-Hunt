extends Node3D
## Geometry is baked from original vacuum.glb in bind coordinates, by pivot/material.
const PARTS = preload("res://models/vehicle_parts.glb")
const HOSE = preload("res://models/Hose.gdshader")
static var hose_mesh: ArrayMesh
static var air_mesh:ArrayMesh
var air:MeshInstance3D
var air_mat:ShaderMaterial
var _flag_paint:=false
var chassis: Node3D
var nozzle: Node3D
var pivots: Array = []
var paint: Array = []
var _finishes: Array[ShaderMaterial]=[]
const ACTOR=preload("res://models/Actor.gdshader")
const DEPTH=preload("res://models/workshop_depth.png")
const FINISHES=preload("res://models/finishes.gd")
var cable_mat: ShaderMaterial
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
	var dup:={}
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
		for j in m.mesh.get_surface_count():
			var mat: Material=m.mesh.surface_get_material(j)
			if not mat: continue
			var key:=mat.resource_name.to_lower().replace("_"," ")
			if not dup.has(key):
				var cp:=ShaderMaterial.new()
				cp.shader=ACTOR
				var prop:Array=FINISHES.DATA.get(key,[.04,.04,.045,.58,.02])
				cp.set_shader_parameter("pigment",Vector3(prop[0],prop[1],prop[2]))
				cp.set_shader_parameter("rough",prop[3]);cp.set_shader_parameter("metal",prop[4])
				if key.contains("vermilion") or key.contains("signal red"): paint.append([cp,key.contains("signal red")])
				dup[key]=cp;_finishes.append(cp)
			m.set_surface_override_material(j,dup[key])
	parts.queue_free()
	cable_mat=ShaderMaterial.new()
	cable_mat.shader=HOSE
	var rubber:Array=FINISHES.DATA["flexible graphite rubber"]
	cable_mat.set_shader_parameter("pigment",Vector3(rubber[0],rubber[1],rubber[2]));cable_mat.set_shader_parameter("rough",rubber[3]);cable_mat.set_shader_parameter("metal",rubber[4]);_finishes.append(cable_mat)
	var cable:=MeshInstance3D.new()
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
	for i in 7: cable_mat.set_shader_parameter(["a","b","c","d","e","f","g"][i],values[i])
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
		for mp in paint:
			var linear_color:=Vector3(pow(tint.r,2.2),pow(tint.g,2.2),pow(tint.b,2.2))
			linear_color=Vector3.ONE*.07+linear_color*.9 if mp[1] else linear_color.max(Vector3.ONE*.004)
			if is_flag:
				var pid:=int(p.get("color",0))
				if pid==0: linear_color=Vector3(.039,.30,.69) if mp[1] else Vector3(.019,.145,.42)
				elif pid==1: linear_color=Vector3(.95,.63,.027) if mp[1] else Vector3(.79,.38,.013)
				else:
					var f:Array=FINISHES.DATA["signal red" if mp[1] else "vermilion enamel"]
					linear_color=Vector3(f[0],f[1],f[2])
			mp[0].set_shader_parameter("pigment",linear_color)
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