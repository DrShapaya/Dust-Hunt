extends RefCounted
## Only these three optional trials have reviewed per-grain capacities.
## Not a campaign unlock, campaign level ID, save slot or replacement.
const IDS := ["fox","satellite","telescope"]
const TITLES := {"fox":"Лиса","satellite":"Спутник","telescope":"Телескоп"}
const COUNTS := {"fox":12,"satellite":9,"telescope":9}
const SAVE := "user://capacity_trials_v1.cfg"

static func enabled() -> bool:
	return bool(ProjectSettings.get_setting("dust_hunt/experimental/capacity_workshop",false))

static func permits(id:String) -> bool:
	return enabled() and IDS.has(id)

static func completed(id:String) -> bool:
	if not IDS.has(id):return false
	var f:=ConfigFile.new()
	return f.load(SAVE)==OK and bool(f.get_value("completed",id,false))

static func mark_completed(id:String) -> bool:
	if not permits(id):return false
	var f:=ConfigFile.new()
	var err:=f.load(SAVE)
	if err!=OK and err!=ERR_FILE_NOT_FOUND:return false
	f.set_value("completed",id,true)
	# File contains optional trial badges only. Never write ordinary campaign data.
	return f.save(SAVE)==OK
