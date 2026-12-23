extends SceneTree
# Drive the native extension through Godot's frame lifecycle: initialization and
# fixed steps occur AFTER _initialize, with the JS environment pumped by the engine.
var k
var args:PackedStringArray
var id:String
var sec:=0
var cycles:=0
var s:Dictionary
var loaded:=false
var next_tap:=0
var orders:Array
var playticks:=0
func _initialize():
	call_deferred("_start")
func _start():
	args=OS.get_cmdline_user_args()
	id=args[0] if args.size() else "flag"
	var script=load("res://gameplay/SandKernel.js")
	if script==null or not script.can_instantiate():
		printerr("No native JS runtime");quit(2);return
	k=script.new()
	k.init_level(id)
	s=JSON.parse_string(k.summary_json())
	print("START ",id," ",s)
	var f:PackedByteArray=k.transforms_bytes()
	if f.size()!=int(s.total)*64:quit(3);return
	orders=[2,1,0,4,3] if args.size()>1 and args[1]=="reverse" else [0,1,2,3,4]
	loaded=true
func _physics_process(_dt):
	if not loaded:return false
	if args.size()<2:
		k.advance_steps(3)
		print("KERNEL SMOKE ",k.summary_json())
		quit(0);return false
	if s.settling:
		k.advance_steps(15);cycles+=15;s=JSON.parse_string(k.summary_json())
		if cycles>9000:quit(5)
		return false
	if playticks%180==0 and next_tap<s.stock.size():
		if not k.dispatch_robot(orders[next_tap]):
			printerr("Invalid tap ",next_tap);quit(4);return false
		next_tap+=1
	k.advance_steps(3);playticks+=3
	if playticks%90!=0:return false
	s=JSON.parse_string(k.summary_json());sec+=1
	if sec%60==0:print("PROGRESS ",id," ",sec," ",s.stock)
	if s.cleared:
		print("CAMPAIGN PASS ",id," seconds=",sec," removed=",s.total," state=",s)
		quit(0)
	elif sec>600:
		printerr("CAMPAIGN FAILED ",id," ",s);quit(1)
	return false
