extends RefCounted
## Read-only archive; old badges are not ordinary campaign clears.
const IDS := ["fox","satellite","telescope"]
const TITLES := {"fox":"Лиса","satellite":"Спутник","telescope":"Телескоп"}
const SAVE := "user://capacity_trials_v1.cfg"

static func completed(id:String) -> bool:
	if not IDS.has(id):return false
	var f:=ConfigFile.new()
	return f.load(SAVE)==OK and bool(f.get_value("completed",id,false))
