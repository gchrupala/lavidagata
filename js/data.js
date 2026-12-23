// Static game data: rules, cat traits, shop items, tricks and missions.

export const RULES = {
  startMoney: 1000,
  dailyIncome: 200,
  maxCatPrice: 895,
  dreamCatPrice: 2000, // a cat made to order at the asylum
  vetInterval: 15, // days between required vet visits
  daysPerYear: 30, // the cat ages one year every 30 days
  missionReward: 50,
  missionsPerWeek: 3,
  shelterSize: 14,
  restockEvery: 2, // a new cat arrives at the asylum every few days
  baseCats: 2, // cats the house fits before any new rooms are built
  maxCats: 6, // with every extra room built
  trainingPerDay: 4, // training sessions per cat per day
  emergencyBill: 120, // the vet's bill when a very sick cat collapses
  litterUses: 4, // visits before the litter box needs cleaning
};

// The day clock, in game minutes since midnight. While you play, one game
// minute passes every real second, and actions take time too.
export const CLOCK = { start: 7 * 60, bedtime: 22 * 60, end: 23 * 60 + 59 };

// Food and water are given three times a day, once at each meal time.
// Rooms you can add to the house. Each one makes space for one more cat.
// They are built between the bathroom and the garden, in the order you build them.
export const HOUSE_ROOMS = [
  { id: 'playroom', name: 'Playroom', price: 350, note: 'A climbing wall, a ball pit, a cat wheel and a dangling toy mouse' },
  { id: 'sunroom', name: 'Sunroom', price: 500, note: 'Glass walls, a sunny daybed, a bird feeder and a lemon tree' },
  { id: 'attic', name: 'Attic loft', price: 650, note: 'A high wooden beam with a rope ladder, an old trunk, boxes and cushions' },
  { id: 'library', name: 'Library', price: 800, note: 'Tall bookshelves, a crackling fireplace, an armchair and a globe' },
];

export const MEALS = [
  { name: 'Breakfast', from: 7 * 60, to: 11 * 60 },
  { name: 'Lunch', from: 12 * 60, to: 16 * 60 },
  { name: 'Dinner', from: 17 * 60, to: 22 * 60 },
];

// Game minutes that an action takes.
export const TIME_COST = { feed: 10, water: 5, play: 20, pet: 10, brush: 10, teach: 20, show: 5, treat: 2, catnip: 10, meds: 5, walk: 45, tidy: 10, clean: 10, litter: 10, travel: 20 };

// Chance per day that a cat slips out to the lake, before trust lowers it.
export const ESCAPE = { shy: 0.22, brave: 0.25, aggressive: 0.25, curious: 0.1, playful: 0.07, sweet: 0.04, lazy: 0.03 };

// What a runaway cat is up to at the lake.
// What a runaway cat gets up to at the lake, with how often it happens. The
// texts are in js/lake.js.
export const LAKE_ACTIVITIES = { fish: 3, duck: 3, frog: 2, dock: 2, butterfly: 2, tree: 2, log: 1, boat: 2 };

// The player's look. The default is a girl; the Bag lets you change it.
export const OWNER_DEFAULT = {
  hair: 'pony', hairColor: '#6b4226', skin: '#f2c9a4', face: 'plain', glasses: 'none',
  topStyle: 'tee', pattern: 'plain', top: '#e8708a', bottom: 'skirt', bottomColor: '#4a6fa5',
  shoes: 'flats', shoeColor: '#3b2f2a', hat: 'none', neck: 'none', back: 'none', hold: 'none', accent: '#ffd166',
};
// The playroom upgrade: toys that play with the cats by themselves.
export const PLAY_TOYS_PRICE = 100;
// Nights a watered garden bed at the allotment needs before you can pick it.
export const BED_NIGHTS = 3;
// Tops that are a whole dress: the bottoms are hidden under them.
export const OWNER_DRESSES = ['dress', 'gown', 'robe', 'nightie', 'onesie'];
export const OWNER_OPTIONS = {
  hair: [['pony', 'Ponytail'], ['sidepony', 'Side ponytail'], ['long', 'Long'], ['wavy', 'Wavy'], ['ringlets', 'Ringlets'],
    ['bob', 'Bob'], ['bangs', 'Bangs'], ['sweep', 'Side fringe'], ['pixie', 'Pixie'], ['short', 'Short'], ['quiff', 'Quiff'],
    ['buzz', 'Buzz cut'], ['buns', 'Space buns'], ['puffs', 'Afro puffs'], ['topknot', 'Top knot'], ['pigtails', 'Pigtails'],
    ['twintails', 'Twin tails'], ['braids', 'Braids'], ['sidebraid', 'Side braid'], ['curly', 'Curly'], ['afro', 'Afro'],
    ['locs', 'Locs'], ['spiky', 'Spiky'], ['mohawk', 'Mohawk']],
  hairColor: ['#1f1612', '#4a2e1f', '#6b4226', '#a8642e', '#d8a25e', '#8e3b26', '#6e1f35', '#c94f2e', '#e0453a', '#e2b25c', '#f1e3b5',
    '#8a8fa8', '#e8e6e3', '#f28bb6', '#c8b6e2', '#9b6bd6', '#a8e0f0', '#4f8fd6', '#2fb3a5', '#6dbb5a'],
  skin: ['#fff1e8', '#fde7d6', '#fbe0c8', '#f2c9a4', '#e6c3a8', '#e8b88f', '#d9a77c', '#c18a5e', '#b07a52', '#a06b46', '#8d5a3b', '#7a4e33', '#5b3a26', '#45291b'],
  face: [['plain', 'Smile'], ['grin', 'Big grin'], ['wink', 'Wink'], ['tongue', 'Tongue out'], ['smirk', 'Smirk'], ['surprised', 'Surprised'],
    ['sleepy', 'Sleepy'], ['freckles', 'Freckles'], ['lashes', 'Lashes'], ['rosy', 'Rosy cheeks'], ['whiskers', 'Whiskers'],
    ['moustache', 'Moustache'], ['beard', 'Beard'], ['clown', 'Clown nose']],
  glasses: [['none', 'None'], ['round', 'Round'], ['square', 'Square'], ['cateye', 'Cat-eye'], ['aviators', 'Aviators'],
    ['sunglasses', 'Sunglasses'], ['hearts', 'Heart shades'], ['stars', 'Star shades'], ['goggles', 'Swim goggles'],
    ['monocle', 'Monocle'], ['mask', 'Hero mask'], ['patch', 'Eye patch'], ['sleepmask', 'Sleep mask']],
  topStyle: [['tee', 'T-shirt'], ['long', 'Long sleeves'], ['tank', 'Tank top'], ['puff', 'Blouse'], ['shirt', 'Shirt'],
    ['sailor', 'Sailor top'], ['hoodie', 'Hoodie'], ['sweater', 'Jumper'], ['turtleneck', 'Turtleneck'], ['cardigan', 'Cardigan'],
    ['jacket', 'Jacket'], ['raincoat', 'Raincoat'], ['vest', 'Waistcoat'], ['pirate', 'Pirate coat'], ['smock', 'Painter\'s smock'],
    ['chef', 'Chef\'s jacket'], ['labcoat', 'Doctor\'s coat'], ['pyjamas', 'Pyjama top'], ['dress', 'Dress'], ['gown', 'Ball gown'],
    ['robe', 'Wizard robe'], ['nightie', 'Nightie'], ['onesie', 'Cat onesie']],
  pattern: [['plain', 'Plain'], ['stripes', 'Stripes'], ['dots', 'Dots'], ['checks', 'Checks'], ['zigzag', 'Zigzag'], ['leopard', 'Leopard'],
    ['heart', 'Heart'], ['star', 'Star'], ['flower', 'Flower'], ['cat', 'Cat'], ['paw', 'Paw print'], ['fish', 'Little fish'],
    ['rainbow', 'Rainbow'], ['moon', 'Moon'], ['splats', 'Paint splats'], ['starry', 'Little stars'], ['skull', 'Skull'], ['anchor', 'Anchor']],
  top: ['#e8708a', '#f7b6c8', '#c0504d', '#7a2e4a', '#f2a541', '#d9a93a', '#f6d55c', '#a8dcc0', '#5aae7a', '#2fb3a5', '#9fd3f0',
    '#4f8fd6', '#3a4f8f', '#c8b6e2', '#9a6ad0', '#8b5a3c', '#f4f1ea', '#3b3b3b'],
  bottom: [['skirt', 'Skirt'], ['pleated', 'Pleated skirt'], ['tartan', 'Tartan skirt'], ['maxi', 'Long skirt'], ['tutu', 'Tutu'],
    ['tights', 'Stripy tights'], ['trousers', 'Trousers'], ['flares', 'Flares'], ['cargo', 'Cargo trousers'], ['joggers', 'Joggers'],
    ['culottes', 'Culottes'], ['leggings', 'Leggings'], ['shorts', 'Shorts'], ['overalls', 'Dungarees'], ['ragged', 'Ragged trousers'],
    ['checked', 'Checked trousers'], ['pyjamas', 'Pyjama bottoms']],
  bottomColor: ['#4a6fa5', '#7fa7d6', '#2f3a4a', '#3b3b3b', '#c0504d', '#e8708a', '#f2a541', '#d9a93a', '#c8b6e2', '#9a6ad0',
    '#a8dcc0', '#6a8f5c', '#8b5a3c', '#c9a35a', '#f4f1ea'],
  shoes: [['flats', 'Flats'], ['maryjanes', 'Mary Janes'], ['ballet', 'Ballet shoes'], ['sneakers', 'Sneakers'], ['hightops', 'High-tops'],
    ['sandals', 'Sandals'], ['flipflops', 'Flip-flops'], ['boots', 'Boots'], ['wellies', 'Wellies'], ['skates', 'Roller skates'],
    ['slippers', 'Cat slippers'], ['cowboy', 'Cowboy boots'], ['pointy', 'Pointy shoes'], ['clown', 'Clown shoes'], ['barefoot', 'Bare feet']],
  shoeColor: ['#3b2f2a', '#8b5a3c', '#f4f1ea', '#c0c6cc', '#e8708a', '#c0504d', '#f2a541', '#f6d55c', '#5aae7a', '#4f8fd6', '#3a4f8f',
    '#c8b6e2', '#9a6ad0'],
  hat: [['none', 'None'], ['bow', 'Bow'], ['headband', 'Headband'], ['flower', 'Flower'], ['flowercrown', 'Flower crown'],
    ['clips', 'Hair clips'], ['catears', 'Cat ears'], ['bunny', 'Bunny ears'], ['headphones', 'Headphones'], ['cap', 'Cap'],
    ['beanie', 'Beanie'], ['beret', 'Beret'], ['sunhat', 'Sun hat'], ['party', 'Party hat'], ['santa', 'Santa hat'],
    ['witch', 'Witch hat'], ['wizard', 'Wizard hat'], ['pirate', 'Pirate hat'], ['headscarf', 'Pirate scarf'], ['cowboy', 'Cowboy hat'],
    ['chef', 'Chef\'s hat'], ['sailorhat', 'Sailor hat'], ['nightcap', 'Nightcap'], ['antennae', 'Bug antennae'], ['halo', 'Halo'], ['unicorn', 'Unicorn horn'],
    ['tiara', 'Tiara'], ['crown', 'Crown']],
  neck: [['none', 'None'], ['scarf', 'Scarf'], ['bandana', 'Bandana'], ['necklace', 'Necklace'], ['pearls', 'Pearls'],
    ['bowtie', 'Bow tie'], ['tie', 'Tie'], ['bell', 'Bell collar'], ['ruff', 'Ruff collar'], ['stethoscope', 'Stethoscope']],
  back: [['none', 'None'], ['cape', 'Cape'], ['fairy', 'Fairy wings'], ['angel', 'Angel wings'], ['bat', 'Bat wings'], ['bee', 'Bee wings'],
    ['backpack', 'Backpack'], ['tail', 'Cat tail'], ['parrot', 'Parrot']],
  hold: [['none', 'None'], ['wand', 'Magic wand'], ['sword', 'Toy sword'], ['brush', 'Paintbrush'], ['spoon', 'Wooden spoon'],
    ['telescope', 'Telescope'], ['mic', 'Microphone'], ['bouquet', 'Flowers'], ['lollipop', 'Lollipop'], ['teddy', 'Teddy bear'],
    ['balloon', 'Balloon']],
  accent: ['#ffd166', '#f2a541', '#f28bb6', '#f7b6c8', '#e0453a', '#a8dcc0', '#5aae7a', '#2fb3a5', '#4f8fd6', '#9a6ad0', '#8b5a3c',
    '#c0c6cc', '#ffffff', '#3b3b3b'],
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
  bluePoint:   { label: 'Blue point',    base: '#f1ece6', dark: '#c9c0b8', points: '#6f7a8a', eyes: ['#5aa9e6'] },
  bengal:      { label: 'Spotted',       base: '#d9a35a', dark: '#9c6a2c', spots: '#5a3a1c', eyes: ['#9bc53d', '#d9a62e'] },
  hairless:    { label: 'Hairless',      base: '#ecc9bb', dark: '#c49a8a', eyes: ['#9bc53d', '#5aa9e6'] },
  ruddy:       { label: 'Ruddy',         base: '#c98a4f', dark: '#8a5a2c', eyes: ['#d9a62e', '#9bc53d'] },
  sable:       { label: 'Sable',         base: '#5e3f2a', dark: '#3a2414', eyes: ['#e8c547'] },
  lilac:       { label: 'Lilac',         base: '#cbbcc6', dark: '#9a8794', eyes: ['#d98a2e', '#9bc53d'] },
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
  'Ragdoll':           { weight: 1, coats: ['siamese', 'bluePoint'], size: [1.05, 1.18], fluffy: true, eyes: ['#5aa9e6'] },
  'Sphynx':            { weight: 0.7, coats: ['hairless'], size: [0.85, 0.98], slim: true, ears: 1.35 },
  'Scottish Fold':     { weight: 1, coats: ['grey', 'cream', 'tabbyGrey', 'lilac'], size: [0.9, 1.02], chubby: true, ears: 0.45 },
  'Abyssinian':        { weight: 1, coats: ['ruddy'], size: [0.88, 1.0], slim: true, ears: 1.2 },
  'Norwegian Forest':  { weight: 1, coats: ['tabbyBrown', 'white', 'tabbyGinger'], size: [1.08, 1.2], fluffy: true, tufts: true, ears: 1.05 },
  'Burmese':           { weight: 1, coats: ['sable'], size: [0.9, 1.02], ears: 0.95 },
  'Turkish Angora':    { weight: 0.8, coats: ['white', 'cream'], size: [0.88, 1.0], fluffy: true, slim: true, ears: 1.15 },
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

export const ALLERGENS = ['chicken', 'fish', 'beef', 'grain', 'duck'];

export const SCARS = [
  'Small scar on the left ear', 'Old scratch scar on the nose', 'Healed scar on the tail',
  'Scar on the right front paw', 'Notch in the right ear',
];

// Illnesses. Each one shows its own symptom at home, is found with one of the vet's
// tools, and has its own treatment. `meds` is medicine to give at home afterwards.
//   symptom: sneeze | vomit | headshake | scratch | limp | rub
//   treat.kind: tap (tap a spot on the cat) | rub (scrub the whole cat)
export const ILLNESSES = {
  cold: {
    name: 'a cold', symptom: 'sneeze', lines: ['Achoo!', '*sniff sniff*', 'Achoo!'], hint: 'keeps sneezing',
    tool: 'thermo', finding: 'Temperature 39.7 °C: a fever and a runny nose. It is a cold.',
    treat: { kind: 'tap', tool: 'spoon', target: 'mouth', taps: 3, verb: 'Give the cough syrup' },
    meds: { name: 'cough syrup', doses: 2 },
  },
  tummy: {
    name: 'an upset tummy', symptom: 'vomit', lines: ['*hurk*', 'blegh…'], hint: 'is throwing up',
    tool: 'stetho', finding: 'Gurgle gurgle: the tummy is upset.',
    treat: { kind: 'tap', tool: 'pill', target: 'mouth', taps: 2, verb: 'Give the tummy pill' },
    meds: { name: 'tummy pills', doses: 2 },
  },
  ear: {
    name: 'an ear infection', symptom: 'headshake', lines: ['*shake shake*', 'mrrr…'], hint: 'keeps shaking their head',
    tool: 'otoscope', finding: 'The ear is red and sore inside: an ear infection.',
    treat: { kind: 'tap', tool: 'drops', target: 'ear', taps: 3, verb: 'Put in the ear drops' },
    meds: { name: 'ear drops', doses: 2 },
  },
  fleas: {
    name: 'fleas', symptom: 'scratch', lines: ['*scratch scratch*', '*itch itch*'], hint: 'is scratching all the time',
    tool: 'comb', finding: 'Fleas! Tiny jumping dots in the fur.',
    treat: { kind: 'rub', tool: 'sponge', verb: 'Scrub with flea shampoo', particle: 'soap' },
    meds: null,
  },
  paw: {
    name: 'a sore paw', symptom: 'limp', lines: ['mew…', '*limps*'], hint: 'is limping',
    tool: 'hands', finding: 'The front paw is swollen. It needs a bandage.',
    treat: { kind: 'tap', tool: 'bandage', target: 'paw', taps: 4, verb: 'Wrap the bandage' },
    meds: null, bandage: 3,
  },
  eyes: {
    name: 'itchy eyes', symptom: 'rub', lines: ['*rubs eyes*', '*blink blink*'], hint: 'keeps rubbing their eyes',
    tool: 'light', finding: 'Red, watery eyes: an eye infection.',
    treat: { kind: 'tap', tool: 'drops', target: 'eyes', taps: 3, verb: 'Put in the eye drops' },
    meds: { name: 'eye drops', doses: 2 },
  },
  allergy: {
    name: 'an allergic reaction', symptom: 'scratch', lines: ['*itch itch*', 'mrrow…'], hint: 'is itchy after eating',
    tool: 'hands', finding: 'Red, itchy skin: an allergic reaction to food.',
    treat: { kind: 'tap', tool: 'syringe', target: 'back', taps: 1, verb: 'Give the allergy injection' },
    meds: null,
  },
};
// Illnesses a cat can catch by chance (allergies come from food).
export const RANDOM_ILLNESSES = ['cold', 'tummy', 'ear', 'fleas', 'paw', 'eyes'];

// The vet's exam tools and what they show on a healthy cat.
export const VET_TOOLS = {
  stetho:   { label: 'Stethoscope', verb: 'Listen to the heart', normal: 'Heart and tummy sound fine.' },
  thermo:   { label: 'Thermometer', verb: 'Take the temperature', normal: 'Temperature 38.5 °C: normal.' },
  otoscope: { label: 'Ear light', verb: 'Look in the ears', normal: 'The ears are clean.' },
  light:    { label: 'Eye torch', verb: 'Check the eyes', normal: 'The eyes are bright and clear.' },
  comb:     { label: 'Flea comb', verb: 'Comb the fur', normal: 'Clean fur: no fleas.' },
  hands:    { label: 'Hands', verb: 'Feel the paws and skin', normal: 'Paws and skin feel fine.' },
};
export const CHECKUP_TOOLS = 4; // tools to use in a normal check-up

// kind: food | bed | toy | furniture | extra. Furniture is placed in the house and the cats use it.
export const SHOP_ITEMS = [
  { id: 'food-chicken', kind: 'food',  name: 'Chicken kibble',    price: 18, servings: 7, ingredients: ['chicken', 'grain'], color: '#f2c14e' },
  { id: 'food-salmon',  kind: 'food',  name: 'Salmon pâté',       price: 24, servings: 7, ingredients: ['fish'],             color: '#f08a7e' },
  { id: 'food-beef',    kind: 'food',  name: 'Beef chunks',       price: 22, servings: 7, ingredients: ['beef', 'grain'],    color: '#b5654a' },
  { id: 'food-turkey',  kind: 'food',  name: 'Grain-free turkey', price: 28, servings: 7, ingredients: ['turkey'],           color: '#8cc084' },
  { id: 'food-tuna',    kind: 'food',  name: 'Tuna flakes',       price: 20, servings: 7, ingredients: ['fish'],             color: '#7fb3d5' },
  { id: 'food-duck',    kind: 'food',  name: 'Duck & pea',        price: 26, servings: 7, ingredients: ['duck'],             color: '#c9a35a' },
  { id: 'food-rabbit',  kind: 'food',  name: 'Rabbit stew',       price: 30, servings: 7, ingredients: ['rabbit'],           color: '#c98fb0' },
  { id: 'bed-cushion',  kind: 'bed',   name: 'Round cushion',     price: 35 },
  { id: 'bed-basket',   kind: 'bed',   name: 'Wicker basket',     price: 45 },
  { id: 'bed-donut',    kind: 'bed',   name: 'Fluffy donut bed',  price: 50 },
  { id: 'bed-igloo',    kind: 'bed',   name: 'Cosy igloo',        price: 60 },
  { id: 'toy-yarn',     kind: 'toy',   name: 'Ball of yarn',      price: 5 },
  { id: 'toy-ball',     kind: 'toy',   name: 'Bell ball',         price: 4 },
  { id: 'toy-mouse',    kind: 'toy',   name: 'Toy mouse',         price: 6 },
  { id: 'toy-fish',     kind: 'toy',   name: 'Catnip fish',       price: 7 },
  { id: 'toy-wand',     kind: 'toy',   name: 'Feather wand',      price: 12 },
  { id: 'toy-laser',    kind: 'toy',   name: 'Laser pointer',     price: 9 },
  { id: 'furn-post',    kind: 'furniture', name: 'Scratching post', price: 30, room: 'living room', note: 'Saves your sofa' },
  { id: 'furn-tree',    kind: 'furniture', name: 'Cat tree',        price: 75, room: 'living room', note: 'For climbing' },
  { id: 'furn-tank',    kind: 'furniture', name: 'Fish tank',       price: 55, room: 'kitchen', note: 'Cat TV' },
  { id: 'furn-tunnel',  kind: 'furniture', name: 'Crinkle tunnel',  price: 18, room: 'bedroom', note: 'Zoom through it' },
  { id: 'furn-swing',   kind: 'furniture', name: 'Garden hammock',  price: 40, room: 'garden', note: 'A sunny nap spot' },
  { id: 'treats',       kind: 'extra', name: 'Cat treats',        price: 8,  servings: 10, ingredients: ['grain'] },
  { id: 'catnip',       kind: 'extra', name: 'Catnip',            price: 6,  servings: 5 },
  { id: 'collar',       kind: 'extra', name: 'Collar with bell',  price: 12 },
  { id: 'brush',        kind: 'extra', name: 'Grooming brush',    price: 10 },
  { id: 'harness',      kind: 'extra', name: 'Harness & leash',   price: 25 },
];

export const itemById = (id) => SHOP_ITEMS.find((i) => i.id === id);

// Tricks are taught with hand signals (up, down, circle, palm). `reps` is how many
// correctly praised attempts the cat needs before it knows the trick.
export const TRICKS = [
  { name: 'Sit',                 signals: ['down', 'palm'],                 reps: 3, anim: 'sit' },
  { name: 'High five',           signals: ['palm', 'up'],                   reps: 3, anim: 'highfive' },
  { name: 'Spin',                signals: ['circle', 'circle'],             reps: 3, anim: 'spin' },
  { name: 'Come when called',    signals: ['palm', 'down', 'palm'],         reps: 3, anim: 'come' },
  { name: 'Roll over',           signals: ['down', 'circle', 'down'],       reps: 4, anim: 'roll' },
  { name: 'Beg',                 signals: ['up', 'up', 'palm'],             reps: 4, anim: 'beg' },
  { name: 'Jump through a hoop', signals: ['up', 'circle', 'up', 'palm'],   reps: 5, anim: 'jump' },
  { name: 'Fetch',               signals: ['palm', 'down', 'circle', 'up'], reps: 5, anim: 'fetch' },
];
export const trickByName = (n) => TRICKS.find((t) => t.name === n);

// Weekly missions. `metric` is a counter that resets every week.
export const MISSIONS = [
  { id: 'tricks3', text: 'Teach your cat three new tricks',         metric: 'tricks',    target: 3 },
  { id: 'walk1',   text: 'Walk outside with your cat',              metric: 'walks',     target: 1 },
  { id: 'play3',   text: 'Play with your cat three times in a day', metric: 'play3days', target: 1 },
  { id: 'pet5',    text: 'Pet your cat 5 times',                    metric: 'pets',      target: 5 },
  { id: 'brush2',  text: 'Brush your cat twice',                    metric: 'brushes',   target: 2 },
  { id: 'feed5',   text: 'Feed your cat on 5 different days',       metric: 'fedDays',   target: 5 },
  { id: 'meals3',  text: 'Give a cat all three meals in one day, twice', metric: 'fullDays', target: 2 },
  { id: 'treat3',  text: 'Give your cat 3 treats',                  metric: 'treats',    target: 3 },
  { id: 'walk3',   text: 'Go on 3 walks with your cat',             metric: 'walks',     target: 3 },
  { id: 'play10',  text: 'Play with your cat 10 times',             metric: 'plays',     target: 10 },
  { id: 'explore5', text: 'Let your cat explore 5 different things in the house', metric: 'explores', target: 5 },
  { id: 'show3',   text: 'Show off a trick 3 times',                metric: 'shows',     target: 3 },
  { id: 'trick1',  text: 'Teach a cat one new trick',               metric: 'tricks',    target: 1 },
  { id: 'fish2',   text: 'Catch 2 fish at the lake',                metric: 'fish',      target: 2 },
  { id: 'finds3',  text: 'Find 3 treasures on the lake shore',      metric: 'treasures', target: 3 },
  { id: 'skip5',   text: 'Make a stone skip 5 times or more',       metric: 'bigSkips',  target: 1 },
  { id: 'bake8',   text: 'Bake 8 golden rolls at the bakery',       metric: 'golden',    target: 8 },
  { id: 'quiz5',   text: 'Answer 5 questions right in the library quiz', metric: 'quiz', target: 5 },
  { id: 'harvest2', text: 'Harvest 2 garden beds at the allotment', metric: 'harvests', target: 2 },
  { id: 'coins2',  text: 'Find 2 lost coins in the park',           metric: 'coins',     target: 2 },
];

// The first week always uses the three missions from the design document.
export const FIRST_WEEK_MISSIONS = ['tricks3', 'walk1', 'play3'];
