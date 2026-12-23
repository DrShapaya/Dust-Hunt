extends SceneTree
func _initialize():call_deferred("go")
func go():
	var v:=SubViewport.new();v.size=Vector2i(16,16);v.own_world_3d=true;v.render_target_update_mode=SubViewport.UPDATE_ALWAYS;root.add_child(v)
	var s:=DirectionalLight3D.new();v.add_child(s);s.rotation.x=-PI/2
	var c:=Camera3D.new();v.add_child(c);c.position=Vector3(0,3,0);c.rotation.x=-PI/2
	var o:=MeshInstance3D.new();var pl:=PlaneMesh.new();pl.size=Vector2(12,12);o.mesh=pl;v.add_child(o)
	for j in 8:
		var sh:=Shader.new()
		var frag=["ALBEDO=vec3(.86,.8,.69);","ALBEDO=vec3(.86,.8,.69);","ALBEDO=vec3(.86,.8,.69); EMISSION=ALBEDO*.73;","ALBEDO=vec3(.86,.8,.69); EMISSION=ALBEDO*.73;","ALBEDO=vec3(.86,.8,.69); EMISSION=ALBEDO*.73;","ALBEDO=vec3(.86,.8,.69); EMISSION=ALBEDO*.73;","ALBEDO=vec3(0.);EMISSION=vec3(.86,.8,.69);","ALBEDO=vec3(.86,.8,.69);"][j]
		var li=["","","DIFFUSE_LIGHT=vec3(0.);","DIFFUSE_LIGHT=vec3(.27);","DIFFUSE_LIGHT=ALBEDO*.27;","DIFFUSE_LIGHT=vec3(.27*ATTENUATION);","DIFFUSE_LIGHT=vec3(0.);","DIFFUSE_LIGHT=vec3(1.);"][j]
		sh.code="shader_type spatial;render_mode "+("unshaded" if j==0 else "ambient_light_disabled,specular_disabled")+";void fragment(){"+frag+"}void light(){"+li+"}"
		var m:=ShaderMaterial.new();m.shader=sh;o.material_override=m
		for i in 3:await RenderingServer.frame_post_draw
		print("SWATCH",j,": ",v.get_texture().get_image().get_pixel(8,8))
	quit()
