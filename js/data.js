// Static game data: rules, cat traits, shop items, tricks and missions.

export const RULES = {
  startMoney: 1000,
  dailyIncome: 200,
  maxCatPrice: 895,
  vetInterval: 15, // days between required vet visits
  daysPerYear: 30, // the cat ages one year every 30 days
  missionReward: 50,
  missionsPerWeek: 3,
  shelterSize: 10,
};

export const NAMES = [
  'Mochi', 'Luna', 'Simba', 'Oliver', 'Nala', 'Milo', 'Cleo', 'Tiger', 'Pumpkin',
  'Pepper', 'Smokey', 'Bella', 'Shadow', 'Ginger', 'Oreo', 'Biscuit', 'Willow',
  'Felix', 'Misty', 'Socks', 'Coco', 'Jasper', 'Hazel', 'Ziggy', 'Olive', 'Toast',
  'Noodle', 'Pixel', 'Saffron', 'Pip', 'Juno', 'Kiki', 'Dot', 'Mango', 'Sushi',
  'Churro', 'Lola', 'Bruno', 'Tofu', 'Peanut',
];

// Coat colours. `base` is the main fur colour, `dark` is used for outlines and shading.
export const COATS = {
  black:       { label: 'Black',         base: '#2f2b30', dark: '#18151a', eyes: ['#e8c547', '#9bc53d'] },
  white:       { label: 'White',         base: '#f8f5ef', dark: '#d8d0c3', eyes: ['#5aa9e6', '#9bc53d', 'odd'] },
  ginger:      { label: 'Ginger',        base: '#e8954a', dark: '#b8662a', stripes: '#c9732f', eyes: ['#d9a62e', '#9bc53d'] },
  tabbyBrown:  { label: 'Brown tabby',   base: '#a5825f', dark: '#5b4330', stripes: '#4f3a29', eyes: ['#9bc53d', '#d9a62e'] },
  tabbyGrey:   { label: 'Grey tabby',    base: '#aeaeaa', dark: '#6a6a68', stripes: '#575755', eyes: ['#9bc53d', '#d9a62e'] },
  tabbyGinger: { label: 'Ginger tabby',  base: '#eda05a', dark: '#b8662a', stripes: '#c4692a', eyes: ['#d9a62e'] },
  tuxedo:      { label: 'Tuxedo',        base: '#2b282c', dark: '#141215', white: '#f8f5ef', eyes: ['#9bc53d', '#e8c547'] },
  calico:      { label: 'Calico',        base: '#f8f5ef', dark: '#cfc6b8', patches: ['#e8954a', '#2f2b30'], eyes: ['#d9a62e', '#9bc53d'] },
  tortie:      { label: 'Tortoiseshell', base: '#3b2b24', dark: '#22180f', patches: ['#c8742f', '#8a4d22'], eyes: ['#d9a62e'] },
  cream:       { label: 'Cream',         base: '#f1dfbf', dark: '#c9b088', eyes: ['#d98a2e', '#5aa9e6'] },
  grey:        { label: 'Grey',          base: '#9a9a9d', dark: '#69696d', eyes: ['#d98a2e'] },
  blue:        { label: 'Blue-grey',     base: '#8e9aa8', dark: '#5f6a78', eyes: ['#d98a2e'] },
  siamese:     { label: 'Seal point',    base: '#f2e5cf', dark: '#cbb795', points: '#4a3426', eyes: ['#5aa9e6'] },
  bengal:      { label: 'Spotted',       base: '#d9a35a', dark: '#9c6a2c', spots: '#5a3a1c', eyes: ['#9bc53d', '#d9a62e'] },
};

// Breeds ("race" in the design). Mixed cats are the most common.
export const BREEDS = {
  'Mixed':             { weight: 8, coats: ['tabbyBrown', 'tabbyGrey', 'tabbyGinger', 'black', 'white', 'tuxedo', 'calico', 'tortie', 'ginger'], size: [0.85, 1.05] },
  'Persian':           { weight: 1, coats: ['white', 'cream', 'grey', 'black'], size: [0.92, 1.06], fluffy: true, flatFace: true, ears: 0.7 },
  'Siamese':           { weight: 1, coats: ['siamese'], size: [0.85, 0.98], slim: true, ears: 1.25 },
  'Maine Coon':        { weight: 1, coats: ['tabbyBrown', 'tabbyGrey', 'black'], size: [1.12, 1.25], fluffy: true, tufts: true, ears: 1.1 },
  'British Shorthair': { weight: 1, coats: ['blue'], size: [0.95, 1.1], chubby: true, ears: 0.85 },
  'Russian Blue':      { weight: 1, coats: ['blue'], size: [0.88, 1.0], slim: true, eyes: ['#7cc36a'] },
  'Bengal':            { weight: 1, coats: ['bengal'], size: [0.92, 1.05] },
};

// Personality traits. Values are base chances (0..1) that grow with trust.
export const PERSONALITIES = {
  aggressive: { label: 'Aggressive', hiss: 0.6,  purr: 0.05, play: 0.55, pet: 0.45, learn: 0.45, walk: 0.6,  explore: 0.5,  knock: 0.3,  hide: 0.05 },
  sweet:      { label: 'Sweet',      hiss: 0.02, purr: 0.65, play: 0.85, pet: 0.98, learn: 0.6,  walk: 0.7,  explore: 0.35, knock: 0.05, hide: 0.05 },
  shy:        { label: 'Shy',        hiss: 0.25, purr: 0.08, play: 0.25, pet: 0.35, learn: 0.35, walk: 0.2,  explore: 0.15, knock: 0,    hide: 0.6 },
  brave:      { label: 'Brave',      hiss: 0.1,  purr: 0.3,  play: 0.85, pet: 0.8,  learn: 0.6,  walk: 0.95, explore: 0.9,  knock: 0.55, hide: 0 },
  playful:    { label: 'Playful',    hiss: 0.05, purr: 0.4,  play: 0.95, pet: 0.8,  learn: 0.7,  walk: 0.75, explore: 0.6,  knock: 0.35, hide: 0.02 },
  lazy:       { label: 'Lazy',       hiss: 0.05, purr: 0.45, play: 0.45, pet: 0.9,  learn: 0.3,  walk: 0.4,  explore: 0.15, knock: 0.05, hide: 0.05 },
  curious:    { label: 'Curious',    hiss: 0.05, purr: 0.35, play: 0.8,  pet: 0.75, learn: 0.85, walk: 0.85, explore: 0.85, knock: 0.45, hide: 0.02 },
};

export const ALLERGENS = ['chicken', 'fish', 'beef', 'grain'];

export const SCARS = [
  'Small scar on the left ear', 'Old scratch scar on the nose', 'Healed scar on the tail',
  'Scar on the right front paw', 'Notch in the right ear',
];

export const ILLNESSES = ['a cold', 'an upset tummy', 'an ear infection', 'fleas', 'a sore paw', 'itchy eyes'];

export const SHOP_ITEMS = [
  { id: 'food-chicken', kind: 'food',  name: 'Chicken kibble',    price: 18, servings: 7, ingredients: ['chicken', 'grain'], color: '#f2c14e' },
  { id: 'food-salmon',  kind: 'food',  name: 'Salmon pâté',       price: 24, servings: 7, ingredients: ['fish'],             color: '#f08a7e' },
  { id: 'food-beef',    kind: 'food',  name: 'Beef chunks',       price: 22, servings: 7, ingredients: ['beef', 'grain'],    color: '#b5654a' },
  { id: 'food-turkey',  kind: 'food',  name: 'Grain-free turkey', price: 28, servings: 7, ingredients: ['turkey'],           color: '#8cc084' },
  { id: 'bed-cushion',  kind: 'bed',   name: 'Round cushion',     price: 35 },
  { id: 'bed-basket',   kind: 'bed',   name: 'Wicker basket',     price: 45 },
  { id: 'bed-igloo',    kind: 'bed',   name: 'Cosy igloo',        price: 60 },
  { id: 'toy-yarn',     kind: 'toy',   name: 'Ball of yarn',      price: 5 },
  { id: 'toy-mouse',    kind: 'toy',   name: 'Toy mouse',         price: 6 },
  { id: 'toy-wand',     kind: 'toy',   name: 'Feather wand',      price: 12 },
  { id: 'treats',       kind: 'extra', name: 'Cat treats',        price: 8,  servings: 10, ingredients: ['grain'] },
  { id: 'brush',        kind: 'extra', name: 'Grooming brush',    price: 10 },
  { id: 'harness',      kind: 'extra', name: 'Harness & leash',   price: 25 },
];

export const itemById = (id) => SHOP_ITEMS.find((i) => i.id === id);

export const TRICKS = ['Sit', 'High five', 'Spin', 'Come when called', 'Roll over', 'Jump through a hoop', 'Beg', 'Fetch'];

// Weekly missions. `metric` is a counter that resets every week.
export const MISSIONS = [
  { id: 'tricks3', text: 'Teach your cat three new tricks',         metric: 'tricks',    target: 3 },
  { id: 'walk1',   text: 'Walk outside with your cat',              metric: 'walks',     target: 1 },
  { id: 'play3',   text: 'Play with your cat three times in a day', metric: 'play3days', target: 1 },
  { id: 'pet10',   text: 'Pet your cat 10 times',                   metric: 'pets',      target: 10 },
  { id: 'brush2',  text: 'Brush your cat twice',                    metric: 'brushes',   target: 2 },
  { id: 'feed5',   text: 'Feed your cat on 5 different days',       metric: 'fedDays',   target: 5 },
  { id: 'treat3',  text: 'Give your cat 3 treats',                  metric: 'treats',    target: 3 },
  { id: 'walk3',   text: 'Go on 3 walks with your cat',             metric: 'walks',     target: 3 },
  { id: 'play10',  text: 'Play with your cat 10 times',             metric: 'plays',     target: 10 },
  { id: 'explore5', text: 'Let your cat explore 5 different things in the house', metric: 'explores', target: 5 },
];

// The first week always uses the three missions from the design document.
export const FIRST_WEEK_MISSIONS = ['tricks3', 'walk1', 'play3'];
