extends Node

const ProgressStore=preload("res://menu/menu_store.gd")

const Trials=preload("res://menu/capacity_trials.gd")
var current: Node
var switching := false

func _ready() -> void:
    get_tree().quit_on_go_back = false
    show_home()

func _replace(next: Node) -> void:
    if is_instance_valid(current):
        remove_child(current)
        current.queue_free()
    current = next
    add_child(current)
    switching = false

func show_home() -> void:
    if switching:
        return
    switching = true
    var scene := load("res://menu/Home.tscn") as PackedScene
    if scene == null:
        push_error("Home scene unavailable")
        switching = false
        return
    var home := scene.instantiate()
    home.connect("start_level", _on_start_level)
    home.connect("start_trial", _on_start_trial)
    _replace(home)

func _on_start_level(level_id: String) -> void:
    if switching or not ProgressStore.is_level_available(level_id):
        return
    switching = true
    _open_level.call_deferred(level_id)

func _open_level(level_id: String) -> void:
    if not ProgressStore.is_level_available(level_id):
        switching = false
        return
    var scene := load("res://gameplay/Game.tscn") as PackedScene
    if scene == null:
        push_error("Game scene unavailable")
        switching = false
        return
    var game := scene.instantiate()
    game.connect("exit_to_home", _on_exit_to_home)
    game.connect("level_completed", _on_level_completed)
    game.call("setup", level_id)
    _replace(game)

func _on_start_trial(id:String) -> void:
    if switching or not Trials.permits(id):return
    switching=true
    _open_trial.call_deferred(id)

func _open_trial(id:String) -> void:
    if not Trials.permits(id):
        switching=false
        return
    var scene:=load("res://gameplay/Game.tscn") as PackedScene
    if scene==null:
        switching=false
        return
    var game:=scene.instantiate()
    game.call("setup_trial",id)
    game.connect("exit_to_home",_on_exit_to_home)
    game.connect("level_completed",_on_trial_completed)
    _replace(game)

func _on_trial_completed(id:String) -> void:
    if switching or not is_instance_valid(current) or not Trials.permits(id):return
    if not current.trial_mode or id!=current.level_id or not current.completed or not bool(current.state.get("cleared",false)):return
    if not Trials.mark_completed(id):push_warning("Trial badge could not be saved")
    switching=true
    _show_trial_result.call_deferred(id)

func _show_trial_result(id:String) -> void:
    var scene:=load("res://menu/TrialResult.tscn") as PackedScene
    if scene==null:
        switching=false
        show_home()
        return
    var result:=scene.instantiate()
    result.trial_id=id
    result.replay.connect(_on_start_trial)
    result.home.connect(_on_exit_to_home)
    _replace(result)

func _on_exit_to_home() -> void:
    show_home.call_deferred()

func _on_level_completed(level_id: String) -> void:
    if not is_instance_valid(current) or not current.has_signal("level_completed"):
        return
    if current.level_id != level_id or not current.completed or not bool(current.state.get("cleared",false)):
        return
    if switching:
        return
    ProgressStore.mark_completed(level_id)
    if not ProgressStore.is_completed(level_id):
        return
    switching = true
    var stat_grains := int(current.state.get("total",0))
    var stat_ticks := int(current.state.get("tick",0))
    _show_victory.call_deferred(level_id,stat_grains,stat_ticks)

func _show_victory(level_id:String,grains:int,ticks:int) -> void:
    if not ProgressStore.is_completed(level_id):
        switching=false
        return
    var scene := load("res://menu/Victory.tscn") as PackedScene
    if scene==null:
        switching=false
        return
    var victory:=scene.instantiate()
    victory.setup(level_id,grains,ticks)
    victory.next_requested.connect(_on_victory_next)
    victory.replay_requested.connect(_on_victory_replay)
    victory.home_requested.connect(_on_exit_to_home)
    _replace(victory)

func _on_victory_next(level_id:String) -> void:
    if not is_instance_valid(current) or not current.has_signal("next_requested") or ProgressStore.active_completed().size()==ProgressStore.IDS.size() or level_id!=ProgressStore.next_level():
        return
    _on_victory_level(level_id)

func _on_victory_replay(level_id:String) -> void:
    if not is_instance_valid(current) or not current.has_signal("replay_requested") or current.level_id!=level_id or not ProgressStore.is_completed(level_id):
        return
    _on_victory_level(level_id)

func _on_victory_level(level_id:String) -> void:
    if switching or not ProgressStore.is_level_available(level_id):
        return
    ProgressStore.save("lastLevel",level_id)
    _on_start_level(level_id)
