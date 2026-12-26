extends Control

const Store = preload("res://menu/menu_store.gd")
const AS = "res://menu/assets/"
var theme_dark := false
var shade: Control
var body: VBoxContainer
var title_label: Label
var ink: Color
var paper: Color
var muted: Color
var teal: Color
var soft: Color
var faces: Dictionary = {}

func palette() -> void:
	theme_dark = bool(Store.read("dark",false))
	ink = Color("#f4e7d2") if theme_dark else Color("#40362d")
	paper = Color("#403a31") if theme_dark else Color("#fffaf0")
	muted = Color("#d0bfa5") if theme_dark else Color("#806f5e")
	teal = Color("#76c2ac") if theme_dark else Color("#226f64")
	soft = Color("#554a3e") if theme_dark else Color("#efe3cd")

func font_face(heavy:bool=false) -> Font:
	if not faces.has(heavy):
		var main := FontVariation.new()
		main.base_font = load(AS+("nunito1.ttf" if heavy else "nunito0.ttf"))
		main.fallbacks = [load(AS+("nunito3.ttf" if heavy else "nunito2.ttf")) as Font]
		faces[heavy] = main
	return faces[heavy]

func face(c:Control, pixels:int, fg:Color, heavy:bool=false) -> void:
	c.add_theme_font_override("font",font_face(heavy))
	c.add_theme_font_size_override("font_size",pixels)
	for key in ["font_color","font_hover_color","font_pressed_color","font_focus_color","font_disabled_color"]:
		c.add_theme_color_override(key,fg)

func box(bg:Color, rad:int, border:Color=Color.TRANSPARENT, width:int=0) -> StyleBoxFlat:
	var sty := StyleBoxFlat.new()
	sty.bg_color=bg
	sty.set_corner_radius_all(rad)
	sty.border_color=border
	sty.set_border_width_all(width)
	sty.set_content_margin_all(0)
	return sty

func panel(p:Node, bg:Color, rad:int=0, border:Color=Color.TRANSPARENT, width:int=0) -> Panel:
	var n:=Panel.new()
	n.mouse_filter=Control.MOUSE_FILTER_IGNORE
	n.add_theme_stylebox_override("panel",box(bg,rad,border,width))
	p.add_child(n)
	return n

func btn(p:Node, txt:String, cb:Callable, px:int=16, bg:Color=Color.TRANSPARENT, radius:int=12, fg:Color=Color.TRANSPARENT) -> Button:
	var n:=Button.new()
	n.text=txt
	n.mouse_default_cursor_shape=Control.CURSOR_POINTING_HAND
	face(n,px,(ink if fg.a==0 else fg))
	n.add_theme_stylebox_override("normal",box(bg,radius))
	n.add_theme_stylebox_override("hover",box(bg.lightened(.04) if bg.a else Color("#77777714"),radius))
	n.add_theme_stylebox_override("pressed",box(bg.darkened(.10) if bg.a else Color("#77777727"),radius))
	n.add_theme_stylebox_override("disabled",box(bg,radius))
	n.add_theme_stylebox_override("focus",box(Color.TRANSPARENT,radius,teal,2))
	if cb.is_valid():
		n.pressed.connect(cb)
	else:
		n.disabled=true
	p.add_child(n)
	return n

func label(p:Node,txt:String,px:int,fg:Color,heavy=false,align:int=HORIZONTAL_ALIGNMENT_CENTER) -> Label:
	var n:=Label.new()
	n.text=txt
	n.horizontal_alignment=align
	n.vertical_alignment=VERTICAL_ALIGNMENT_CENTER
	n.mouse_filter=Control.MOUSE_FILTER_IGNORE
	face(n,px,fg,heavy)
	p.add_child(n)
	return n

func picture(p:Node, path:String, tint:Color=Color.WHITE, cover:bool=false) -> TextureRect:
	var n:=TextureRect.new()
	n.texture=load(path if path.begins_with("res://") else AS+path)
	n.expand_mode=TextureRect.EXPAND_IGNORE_SIZE
	n.stretch_mode=TextureRect.STRETCH_KEEP_ASPECT_COVERED if cover else TextureRect.STRETCH_KEEP_ASPECT_CENTERED
	n.mouse_filter=Control.MOUSE_FILTER_IGNORE
	n.self_modulate=tint
	p.add_child(n)
	return n

func place(c:Control, x:float, y:float, w:float, h:float) -> void:
	c.position=Vector2(x,y)
	c.size=Vector2(maxf(1,w),maxf(1,h))

func rect(c:Control,l:float,t:float,r:float,b:float) -> void:
	c.anchor_left=l
	c.anchor_right=r
	c.anchor_top=t
	c.anchor_bottom=b
	c.offset_left=0
	c.offset_top=0
	c.offset_right=0
	c.offset_bottom=0

func clear_modal() -> void:
	if is_instance_valid(shade):
		shade.visible=false
		shade.queue_free()
	shade=null

func dismiss() -> void:
	clear_modal()

func modal(kicker:String,txt:String) -> void:
	clear_modal()
	shade=ColorRect.new()
	shade.name="Dialog"
	(shade as ColorRect).color=Color("#29211899")
	add_child(shade)
	shade.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	shade.mouse_filter=Control.MOUSE_FILTER_STOP
	var center:=CenterContainer.new()
	shade.add_child(center)
	center.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	var shell:=PanelContainer.new()
	var bs:=box(paper,22,muted.darkened(.2),1)
	bs.set_content_margin_all(17)
	shell.add_theme_stylebox_override("panel",bs)
	shell.custom_minimum_size.x=minf(380,size.x-28)
	center.add_child(shell)
	var scroll:=ScrollContainer.new()
	scroll.horizontal_scroll_mode=ScrollContainer.SCROLL_MODE_DISABLED
	scroll.vertical_scroll_mode=ScrollContainer.SCROLL_MODE_AUTO
	scroll.size_flags_horizontal=SIZE_EXPAND_FILL
	shell.add_child(scroll)
	body=VBoxContainer.new()
	body.size_flags_horizontal=SIZE_EXPAND_FILL
	body.add_theme_constant_override("separation",8)
	scroll.add_child(body)
	var row:=HBoxContainer.new()
	body.add_child(row)
	var stack:=VBoxContainer.new()
	stack.size_flags_horizontal=SIZE_EXPAND_FILL
	row.add_child(stack)
	label(stack,kicker.to_upper(),10,muted,false,HORIZONTAL_ALIGNMENT_LEFT)
	title_label=label(stack,txt,24,ink,true,HORIZONTAL_ALIGNMENT_LEFT)
	var close:=btn(row,"×",dismiss,23,soft,22)
	close.custom_minimum_size=Vector2(44,44)
	close.size_flags_vertical=Control.SIZE_SHRINK_CENTER
	var fit:=func():
		if is_instance_valid(scroll) and is_instance_valid(body) and body.get_parent()==scroll:
			scroll.custom_minimum_size.y=minf(body.get_combined_minimum_size().y,maxf(120,size.y-84))
	body.minimum_size_changed.connect(fit)
	fit.call_deferred()

func row_button(p:Node,txt:String,cb:Callable,accent:bool=false) -> Button:
	var b:=btn(p,txt,cb,16,Color("#277869") if accent else soft,12,Color.WHITE if accent else ink)
	b.custom_minimum_size.y=44
	return b

# Native CheckButton keeps keyboard, touch and accessibility semantics. Godot's
# default hover_pressed ink and focus are white, invisible on our paper palette.
var _switch_icons: Dictionary = {}

func _switch_icon(on:bool, mirrored:bool) -> Texture2D:
	var key:=int(theme_dark)*4+int(on)*2+int(mirrored)
	if not _switch_icons.has(key):
		var track:Color=teal if on else muted
		var thumb:=Color("#29251f") if theme_dark else paper
		var cx:=28 if on!=mirrored else 10
		var svg:='<svg xmlns="http://www.w3.org/2000/svg" width="38" height="22" viewBox="0 0 38 22"><rect x="1" y="2" width="36" height="18" rx="9" fill="#%s"/><circle cx="%d" cy="11" r="6" fill="#%s"/></svg>' % [track.to_html(false),cx,thumb.to_html(false)]
		var img:=Image.new()
		img.load_svg_from_string(svg)
		_switch_icons[key]=ImageTexture.create_from_image(img)
	return _switch_icons[key]

func _style_settings_switch(cb:CheckButton) -> void:
	face(cb,15,ink)
	cb.add_theme_color_override("font_hover_pressed_color",ink)
	cb.add_theme_stylebox_override("focus",box(Color.TRANSPARENT,8,teal,2))
	for state in ["checked","unchecked"]:
		for mirrored in [false,true]:
			var suffix:="" if not mirrored else "_mirrored"
			cb.add_theme_icon_override(state+suffix,_switch_icon(state=="checked",mirrored))
	cb.custom_minimum_size.y=44

func settings_fields(notify:Callable) -> void:
	var cfg:=Store.get_settings()
	for pair in [["sfxVolume","Громкость звука"],["musicVolume","Громкость музыки"]]:
		var key:String=pair[0]
		var line:=HBoxContainer.new()
		body.add_child(line)
		var left:=label(line,pair[1],15,ink,false,HORIZONTAL_ALIGNMENT_LEFT)
		left.size_flags_horizontal=SIZE_EXPAND_FILL
		var amount:=label(line,str(cfg[key])+"%",14,muted)
		var slider:=HSlider.new()
		slider.max_value=100
		slider.step=1
		slider.value=cfg[key]
		slider.custom_minimum_size.y=30
		body.add_child(slider)
		slider.value_changed.connect(func(v): Store.save(key,roundi(v));amount.text=str(roundi(v))+"%";notify.call(key))
	for pair in [["vibration","Вибрация"],["dark","Тёмный режим"]]:
		var key:String=pair[0]
		var cb:=CheckButton.new()
		cb.text=pair[1]
		cb.button_pressed=bool(cfg[key])
		_style_settings_switch(cb)
		body.add_child(cb)
		cb.toggled.connect(func(v): Store.save(key,v);notify.call(key))
