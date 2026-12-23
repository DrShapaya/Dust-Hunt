shader_type spatial;
render_mode unshaded;
#include "res://models/ActorLight.gdshaderinc"
void vertex(){world_p=(MODEL_MATRIX*vec4(VERTEX,1.)).xyz;world_n=normalize(MODEL_NORMAL_MATRIX*NORMAL);}
void fragment(){ALBEDO=actor_color(normalize(world_n),world_p);}
