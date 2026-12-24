extends Node

const ProgressStore=preload("res://menu/menu_store.gd")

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

func _on_exit_to_home() -> void:
    show_home.call_deferred()

func _on_level_completed(level_id: String) -> void:
    if not is_instance_valid(current) or not current.has_signal("level_completed"):
        return
    if current.level_id != level_id or not current.completed or not bool(current.state.get("cleared",false)):
        return
    ProgressStore.mark_completed(level_id)
