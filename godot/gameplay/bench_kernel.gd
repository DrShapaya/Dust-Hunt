extends SceneTree
# Diagnostic only. Report native CPU time per physical tick; excludes rendering.
var k
var slices:=0
var worst:=0
func _initialize():call_deferred("_start")
func _start():
	k=load("res://gameplay/SandKernel.js").new()
	k.init_level("flag")
func _physics_process(_dt):
	if not k:return false
	var t:=Time.get_ticks_usec()
	k.advance_steps(15)
	var cost:=Time.get_ticks_usec()-t
	slices+=1;worst=maxi(worst,cost)
	if slices in [1,4,10,20,30,34,40,52,68,85]:
		print("BENCH tick=",slices*15," wall_ms/physics_step=",snappedf(float(cost)/15000.,.01)," worst_ms/step=",snappedf(float(worst)/15000.,.01)," state=",k.summary_json())
	if slices in [35,47,59]: k.dispatch_robot([35,47,59].find(slices))
	if slices==85:quit()
	return false
