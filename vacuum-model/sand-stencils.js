// A stencil supplies an indexed mask. Every palette entry is a separate
// material and a separate vacuum, even when two swatches are close.
const sandLayouts = {
  fox: {
    label: 'Лиса',
    name: 'Лиса из песка',
    mask: sandFoxMask,
    colors: ['Чёрный', 'Бежевый', 'Оранжевый', 'Тёмно-оранжевый', 'Белый']
      .map((name, tone) => ({ name, rgb: sandFoxMask.tones[tone] })),
  },
  ...Object.fromEntries([
    ['wolf', 'Волк', ['Чёрный', 'Бежевый', 'Серый', 'Тёмно-серый', 'Белый']],
    ['squirrel', 'Белка', ['Тёмно-коричневый', 'Бежевый', 'Оранжевый', 'Тёмно-оранжевый', 'Белый']],
    ['deer', 'Оленёнок', ['Чёрный', 'Бежевый', 'Рыжий', 'Коричневый', 'Белый']],
    ['raccoon', 'Енот', ['Чёрный', 'Бежевый', 'Серый', 'Тёмно-серый', 'Белый']],
    ['hedgehog', 'Ёжик', ['Чёрный', 'Бежевый', 'Тёмно-коричневый', 'Коричневый', 'Белый']],
  ].map(([id, label, names]) => {
    const mask = sandWoodlandMasks[id];
    return [id, {
      label, name: label + ' из песка', mask, fitToScene: true,
      colors: names.map((name, tone) => ({ name, rgb: mask.tones[tone] })),
    }];
  })),
  flag: {
    label: 'Полосы',
    name: 'Три полосы из песка',
    mask: null,
    colors: [
      { name: 'Синий', rgb: [19, 89, 158] },
      { name: 'Жёлтый', rgb: [235, 163, 38] },
      { name: 'Красный', rgb: [186, 57, 41] },
    ],
  },
};
