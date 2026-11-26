'use strict';
/* =====================================================================
   data.js — дані застосунку у вигляді масивів об'єктів (ЛР5)
   Правила: Dungeons & Dragons, Player's Handbook 2024
   ===================================================================== */

// Шість базових характеристик персонажа
const ABILITIES = [
  { key: 'str', short: 'СИЛ', name: 'Сила' },
  { key: 'dex', short: 'СПР', name: 'Спритність' },
  { key: 'con', short: 'СТА', name: 'Статура' },
  { key: 'int', short: 'ІНТ', name: 'Інтелект' },
  { key: 'wis', short: 'МУД', name: 'Мудрість' },
  { key: 'cha', short: 'ХАР', name: 'Харизма' },
];

// Ролі класів (для фільтрації карток)
const ROLES = {
  martial: 'Бійці',
  arcane: 'Тайна магія',
  divine: 'Божественна сила',
};

// Класи персонажів. priority — порядок розподілу стандартного набору
const CLASSES = [
  {
    id: 'barbarian', name: 'Варвар', en: 'Barbarian', role: 'martial', hitDie: 12,
    primary: 'Сила', icon: 'images/classes/barbarian.svg',
    priority: ['str', 'con', 'dex', 'wis', 'cha', 'int'],
    description: 'Лютий воїн, що черпає силу з люті. Володіє майстерністю зброї та витримує удари, які звалили б будь-кого.',
  },
  {
    id: 'fighter', name: 'Воїн', en: 'Fighter', role: 'martial', hitDie: 10,
    primary: 'Сила або Спритність', icon: 'images/classes/fighter.svg',
    priority: ['str', 'con', 'dex', 'wis', 'cha', 'int'],
    description: 'Майстер зброї та обладунків. Опановує найбільше прийомів майстерності зброї та будь-який стиль бою.',
  },
  {
    id: 'rogue', name: 'Пройдисвіт', en: 'Rogue', role: 'martial', hitDie: 8,
    primary: 'Спритність', icon: 'images/classes/rogue.svg',
    priority: ['dex', 'con', 'wis', 'int', 'cha', 'str'],
    description: 'Спритний злодій і розвідник. Підступна атака, хитрі удари та вміння зникати в тінях.',
  },
  {
    id: 'ranger', name: 'Слідопит', en: 'Ranger', role: 'martial', hitDie: 10,
    primary: 'Спритність і Мудрість', icon: 'images/classes/ranger.svg',
    priority: ['dex', 'wis', 'con', 'str', 'int', 'cha'],
    description: 'Мисливець і провідник у дикій природі. Позначає здобич закляттям «Мітка мисливця» вже з 1-го рівня.',
  },
  {
    id: 'wizard', name: 'Чарівник', en: 'Wizard', role: 'arcane', hitDie: 6,
    primary: 'Інтелект', icon: 'images/classes/wizard.svg',
    priority: ['int', 'con', 'dex', 'wis', 'cha', 'str'],
    description: 'Вчений маг, який записує заклинання до книги та змінює реальність силою знань.',
  },
  {
    id: 'warlock', name: 'Чорнокнижник', en: 'Warlock', role: 'arcane', hitDie: 8,
    primary: 'Харизма', icon: 'images/classes/warlock.svg',
    priority: ['cha', 'con', 'dex', 'wis', 'int', 'str'],
    description: 'Уклав угоду з могутнім покровителем в обмін на таємні сили, містичні виклики й потойбічні дари.',
  },
  {
    id: 'cleric', name: 'Жрець', en: 'Cleric', role: 'divine', hitDie: 8,
    primary: 'Мудрість', icon: 'images/classes/cleric.svg',
    priority: ['wis', 'con', 'str', 'cha', 'dex', 'int'],
    description: 'Посередник між смертними та богами. Лікує союзників і карає ворогів божественним світлом.',
  },
  {
    id: 'paladin', name: 'Паладин', en: 'Paladin', role: 'divine', hitDie: 10,
    primary: 'Сила і Харизма', icon: 'images/classes/paladin.svg',
    priority: ['str', 'cha', 'con', 'wis', 'dex', 'int'],
    description: 'Святий воїн, зв’язаний клятвою. Поєднує важкий обладунок, майстерність зброї та божественну кару.',
  },
];

// Види (раніше — раси). У правилах 2024 року вид НЕ дає бонусів до характеристик.
// speed — швидкість у метрах, hpPerLevel — додаткові хіти за рівень
const SPECIES = [
  { id: 'human', name: 'Людина', en: 'Human', speed: 9, trait: 'Винахідливість: Героїчне натхнення після тривалого відпочинку; додаткова риса походження.' },
  { id: 'aasimar', name: 'Аазимар', en: 'Aasimar', speed: 9, trait: 'Небесний опір (некротична та промениста шкода), Цілющі руки, Темнозір.' },
  { id: 'dragonborn', name: 'Драконороджений', en: 'Dragonborn', speed: 9, trait: 'Подих дракона, опір шкоді свого родоводу, Темнозір.' },
  { id: 'dwarf', name: 'Дварф', en: 'Dwarf', speed: 9, hpPerLevel: 1, trait: 'Дварфська витривалість (+1 хіт за рівень), опір отруті, Темнозір 36 м.' },
  { id: 'elf', name: 'Ельф', en: 'Elf', speed: 9, trait: 'Чуття фей (перевага проти зачарування), Транс, Темнозір, ельфійський родовід.' },
  { id: 'gnome', name: 'Гном', en: 'Gnome', speed: 9, trait: 'Гномівська хитрість: перевага на рятівні кидки Інтелекту, Мудрості та Харизми.' },
  { id: 'goliath', name: 'Голіаф', en: 'Goliath', speed: 10.5, trait: 'Велетенський родовід, Могутня статура, Збільшення розміру з 5-го рівня.' },
  { id: 'halfling', name: 'Напіврослик', en: 'Halfling', speed: 9, trait: 'Удача: перекидання «1» на D20-тесті; Хоробрість; Природна непомітність.' },
  { id: 'orc', name: 'Орк', en: 'Orc', speed: 9, trait: 'Адреналіновий ривок, Невгамовна витривалість, Темнозір 36 м.' },
  { id: 'tiefling', name: 'Тифлінг', en: 'Tiefling', speed: 9, trait: 'Пекельний родовід (заклинання та опір), Потойбічна присутність, Темнозір.' },
];

// Передісторії 2024: три характеристики (+2/+1 або +1/+1/+1) та риса походження
const BACKGROUNDS = [
  { id: 'acolyte', name: 'Прислужник храму', abilities: ['int', 'wis', 'cha'], feat: 'Магічний посвячений (жрець)' },
  { id: 'artisan', name: 'Ремісник', abilities: ['str', 'dex', 'int'], feat: 'Майстер-ремісник' },
  { id: 'charlatan', name: 'Шарлатан', abilities: ['dex', 'con', 'cha'], feat: 'Вправний' },
  { id: 'criminal', name: 'Злочинець', abilities: ['dex', 'con', 'int'], feat: 'Пильний' },
  { id: 'entertainer', name: 'Артист', abilities: ['str', 'dex', 'cha'], feat: 'Музикант' },
  { id: 'farmer', name: 'Фермер', abilities: ['str', 'con', 'wis'], feat: 'Міцний', hpPerLevel: 2 },
  { id: 'guard', name: 'Вартовий', abilities: ['str', 'int', 'wis'], feat: 'Пильний' },
  { id: 'guide', name: 'Провідник', abilities: ['dex', 'con', 'wis'], feat: 'Магічний посвячений (друїд)' },
  { id: 'hermit', name: 'Відлюдник', abilities: ['con', 'wis', 'cha'], feat: 'Цілитель' },
  { id: 'merchant', name: 'Торговець', abilities: ['con', 'int', 'cha'], feat: 'Щасливчик' },
  { id: 'noble', name: 'Шляхтич', abilities: ['str', 'int', 'cha'], feat: 'Вправний' },
  { id: 'sage', name: 'Мудрець', abilities: ['con', 'int', 'wis'], feat: 'Магічний посвячений (чарівник)' },
  { id: 'sailor', name: 'Моряк', abilities: ['str', 'dex', 'wis'], feat: 'Бійка в таверні' },
  { id: 'scribe', name: 'Писар', abilities: ['dex', 'int', 'wis'], feat: 'Вправний' },
  { id: 'soldier', name: 'Солдат', abilities: ['str', 'dex', 'con'], feat: 'Нещадний нападник' },
  { id: 'wayfarer', name: 'Мандрівник', abilities: ['dex', 'wis', 'cha'], feat: 'Щасливчик' },
];

const ALIGNMENTS = [
  'Законний добрий', 'Нейтральний добрий', 'Хаотичний добрий',
  'Законний нейтральний', 'Істинно нейтральний', 'Хаотичний нейтральний',
  'Законний злий', 'Нейтральний злий', 'Хаотичний злий',
];

// Стандартний набір значень характеристик
const STANDARD_ARRAY = [15, 14, 13, 12, 10, 8];

// Кубики, які підтримує симулятор
const DICE = [4, 6, 8, 10, 12, 20, 100];
