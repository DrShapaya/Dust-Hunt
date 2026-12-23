extends RefCounted

const IDS = ["fox", "wolf", "squirrel", "deer", "raccoon", "hedgehog", "bear", "hare", "strawberry", "pear", "orange", "watermelon", "icecream", "cupcake", "donut", "cake", "car", "train", "plane", "ship", "balloon", "tractor", "bus", "scooter", "rocket", "saturn", "satellite", "rover", "astronaut", "telescope", "moonbase", "ufo", "plant", "kettle", "lamp", "books", "armchair", "clock", "fireplace", "mug"]
const TITLES = ["Лиса", "Волк", "Белка", "Оленёнок", "Енот", "Ёжик", "Медвежонок", "Зайчонок", "Клубника", "Груша", "Апельсин", "Арбуз", "Мороженое", "Кекс", "Пончик", "Торт", "Автомобиль", "Паровоз", "Самолёт", "Кораблик", "Воздушный шар", "Трактор", "Автобус", "Самокат", "Ракета", "Сатурн", "Спутник", "Луноход", "Космонавт", "Телескоп", "Лунная база", "Летающая тарелка", "Монстера", "Чайник", "Настольная лампа", "Книги", "Кресло", "Будильник", "Камин", "Кружка"]
const AVATARS = ["fox","wolf","squirrel","deer","raccoon","hedgehog"]
const GROUPS = ["Животные", "Фрукты и десерты", "Транспорт", "Космос", "Дом и уют"]
const STARTS = [0, 8, 16, 24, 32]

static func art(id:String) -> String:
	return "res://menu/assets/art_flag.webp" if id=="flag" else "res://menu/assets/catalog/"+id+".webp"

const DEFAULTS = {"sfxVolume":65,"musicVolume":24,"vibration":true,"dark":false}
const FILE = "user://dust_hunt.cfg"

static func read(key: String, fallback: Variant) -> Variant:
	var c := ConfigFile.new()
	if c.load(FILE) != OK:
		return fallback
	return c.get_value("sand",key,fallback)

static func save(key: String, value: Variant) -> void:
	var c := ConfigFile.new()
	if FileAccess.file_exists(FILE):
		c.load(FILE)
	c.set_value("sand",key,value)
	if c.save(FILE) != OK:
		push_warning("Не удалось сохранить настройки Dust Hunt")

static func get_settings() -> Dictionary:
	var result := {}
	for k in DEFAULTS:
		result[k] = read(k,DEFAULTS[k])
	return result

# Filter the display only: never erase a retired ID from the saved album.
static func active_completed() -> Array:
	var visible:Array=[]
	var raw=read("completed",[])
	if raw is Array:
		for id in raw:
			if IDS.has(id) and not visible.has(id): visible.append(id)
	return visible

static func mark_completed(id: String) -> void:
	if not IDS.has(id):
		return
	var current: Array = read("completed",[])
	if not current.has(id):
		current.append(id)
		save("completed",current)

static func title(id: String) -> String:
	return TITLES[maxi(0,IDS.find(id))]
