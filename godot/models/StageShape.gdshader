shader_type spatial;
render_mode cull_disabled, ambient_light_disabled, specular_disabled;
uniform vec4 tint:source_color=vec4(1.);
void fragment(){ALBEDO=tint.rgb*COLOR.r*1.3;ROUGHNESS=1.;}
void light(){DIFFUSE_LIGHT=vec3(mix(.51,1.,ATTENUATION));}
