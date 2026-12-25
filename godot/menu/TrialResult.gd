extends "res://menu/ui.gd"

signal replay(id:String)
signal home
const Trials=preload("res://menu/capacity_trials.gd")
var trial_id:String

func _ready() -> void:
	palette()
	var bg:=ColorRect.new()
	bg.color=paper
	bg.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	add_child(bg)
	modal("Мастерская","Рисунок собран")
	label(body,Trials.TITLES.get(trial_id,""),20,ink,true)
	var msg:=label(body,"Все %d роботов заполнили свои ёмкости."%int(Trials.COUNTS.get(trial_id,0)),15,muted)
	msg.autowrap_mode=TextServer.AUTOWRAP_WORD_SMART
	row_button(body,"Ещё раз",func():replay.emit(trial_id))
	row_button(body,"В меню",func():home.emit(),true)

func dismiss() -> void:
	home.emit()

func _notification(what:int) -> void:
	if what==NOTIFICATION_WM_GO_BACK_REQUEST:home.emit()
