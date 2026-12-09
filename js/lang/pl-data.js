// Polish translations, keyed by the English text. See js/i18n.js.
// These are the strings from js/data.js (they stay English there and are
// wrapped with t() where they are shown), plus the few strings drawn by
// js/cats.js and js/art.js.
import { pn, sx } from './grammar.js';

// An adjective about a cat: feminine for a female cat, masculine otherwise
// (also when no cat is passed).
const adj = (fem, masc) => (p) => sx(p, fem, masc);

export default {
  // ---- generic words (i18n core and util) ----
  'and': 'i',
  'the cat': 'kot',

  // ---- rooms you can build (HOUSE_ROOMS) ----
  'Playroom': 'Pokój zabaw',
  'A climbing wall, a ball pit, a cat wheel and a dangling toy mouse': 'Ścianka wspinaczkowa, basen z kulkami, kołowrotek dla kota i myszka na sznurku',
  'Sunroom': 'Oranżeria',
  'Glass walls, a sunny daybed, a bird feeder and a lemon tree': 'Szklane ściany, słoneczna leżanka, karmnik dla ptaków i drzewko cytrynowe',
  'Attic loft': 'Poddasze',
  'A high wooden beam with a rope ladder, an old trunk, boxes and cushions': 'Wysoka drewniana belka z drabinką ze sznurka, stary kufer, pudła i poduszki',
  'Library': 'Biblioteka',
  'Tall bookshelves, a crackling fireplace, an armchair and a globe': 'Wysokie regały z książkami, trzaskający kominek, fotel i globus',

  // ---- meals (MEALS) ----
  'Breakfast': 'Śniadanie',
  'Lunch': 'Obiad',
  'Dinner': 'Kolacja',

  // ---- the player's look (OWNER_OPTIONS) ----
  // hair
  'Ponytail': 'Kucyk',
  'Long': 'Długie',
  'Wavy': 'Falowane',
  'Bob': 'Bob',
  'Bangs': 'Grzywka',
  'Pixie': 'Pixie',
  'Short': 'Krótkie',
  'Buzz cut': 'Na zapałkę',
  'Space buns': 'Dwa koczki',
  'Top knot': 'Kok na czubku',
  'Pigtails': 'Dwa kucyki',
  'Braids': 'Warkocze',
  'Curly': 'Kręcone',
  'Afro': 'Afro',
  'Spiky': 'Na jeża',
  'Mohawk': 'Irokez',
  // face
  'Smile': 'Uśmiech',
  'Big grin': 'Szeroki uśmiech',
  'Freckles': 'Piegi',
  'Lashes': 'Rzęsy',
  'Rosy cheeks': 'Rumiane policzki',
  // glasses (and hats: 'None')
  'None': 'Brak',
  'Round': 'Okrągłe',
  'Square': 'Kwadratowe',
  'Sunglasses': 'Przeciwsłoneczne',
  'Heart shades': 'Serduszka',
  // tops
  'T-shirt': 'Koszulka',
  'Long sleeves': 'Długi rękaw',
  'Tank top': 'Na ramiączkach',
  'Blouse': 'Bluzka',
  'Hoodie': 'Bluza z kapturem',
  'Turtleneck': 'Golf',
  'Jacket': 'Kurtka',
  'Dress': 'Sukienka',
  // patterns
  'Plain': 'Gładki',
  'Stripes': 'Paski',
  'Dots': 'Kropki',
  'Checks': 'Kratka',
  'Heart': 'Serduszko',
  'Star': 'Gwiazdka',
  'Flower': 'Kwiatek',
  'Cat': 'Kotek',
  // bottoms
  'Skirt': 'Spódniczka',
  'Long skirt': 'Długa spódnica',
  'Tutu': 'Tutu',
  'Trousers': 'Spodnie',
  'Flares': 'Dzwony',
  'Leggings': 'Legginsy',
  'Shorts': 'Szorty',
  'Dungarees': 'Ogrodniczki',
  // shoes
  'Flats': 'Baleriny',
  'Sneakers': 'Trampki',
  'Sandals': 'Sandały',
  'Boots': 'Botki',
  'Wellies': 'Kalosze',
  'Cat slippers': 'Kocie kapcie',
  // hats
  'Bow': 'Kokarda',
  'Headband': 'Opaska',
  'Hair clips': 'Spinki',
  'Cat ears': 'Kocie uszy',
  'Cap': 'Czapka z daszkiem',
  'Beanie': 'Czapka',
  'Sun hat': 'Kapelusz',
  'Crown': 'Korona',

  // ---- coat colours (COATS): adjectives about the cat ----
  'Black': adj('Czarna', 'Czarny'),
  'White': adj('Biała', 'Biały'),
  'Ginger': adj('Ruda', 'Rudy'),
  'Brown tabby': adj('Brązowa pręgowana', 'Brązowy pręgowany'),
  'Grey tabby': adj('Szara pręgowana', 'Szary pręgowany'),
  'Ginger tabby': adj('Ruda pręgowana', 'Rudy pręgowany'),
  'Tuxedo': adj('Czarno-biała', 'Czarno-biały'),
  'Calico': adj('Trójkolorowa', 'Trójkolorowy'),
  'Tortoiseshell': adj('Szylkretowa', 'Szylkretowy'),
  'Cream': adj('Kremowa', 'Kremowy'),
  'Grey': adj('Szara', 'Szary'),
  'Blue-grey': adj('Niebieskoszara', 'Niebieskoszary'),
  'Seal point': adj('Jasna z ciemnym pyszczkiem', 'Jasny z ciemnym pyszczkiem'),
  'Blue point': adj('Jasna z szarym pyszczkiem', 'Jasny z szarym pyszczkiem'),
  'Spotted': adj('Cętkowana', 'Cętkowany'),
  'Hairless': adj('Bezwłosa', 'Bezwłosy'),
  'Ruddy': adj('Rudobrązowa', 'Rudobrązowy'),
  'Sable': adj('Ciemnobrązowa', 'Ciemnobrązowy'),
  'Lilac': adj('Liliowa', 'Liliowy'),

  // ---- breeds (BREEDS keys, shown by raceLabel in js/cats.js) ----
  'Mixed': 'Dachowiec',
  // The coat here agrees with "dachowiec", so cats.js passes no cat params.
  'Mixed ({coat})': 'Dachowiec ({coat})',
  'Persian': 'Kot perski',
  'Siamese': 'Kot syjamski',
  'Maine Coon': 'Maine coon',
  'British Shorthair': 'Kot brytyjski krótkowłosy',
  'Russian Blue': 'Kot rosyjski niebieski',
  'Bengal': 'Kot bengalski',
  'Ragdoll': 'Ragdoll',
  'Sphynx': 'Sfinks',
  'Scottish Fold': 'Kot szkocki zwisłouchy',
  'Abyssinian': 'Kot abisyński',
  'Norwegian Forest': 'Norweski kot leśny',
  'Burmese': 'Kot burmski',
  'Turkish Angora': 'Angora turecka',

  // ---- personalities (PERSONALITIES): adjectives about the cat ----
  'Aggressive': adj('Zadziorna', 'Zadziorny'),
  'Sweet': adj('Słodka', 'Słodki'),
  'Shy': adj('Nieśmiała', 'Nieśmiały'),
  'Brave': adj('Odważna', 'Odważny'),
  'Playful': adj('Figlarna', 'Figlarny'),
  'Lazy': adj('Leniwa', 'Leniwy'),
  'Curious': adj('Ciekawska', 'Ciekawski'),

  // ---- allergens and food ingredients (nominative, for lists after a colon) ----
  'chicken': 'kurczak',
  'fish': 'ryba',
  'beef': 'wołowina',
  'grain': 'zboża',
  'duck': 'kaczka',
  'turkey': 'indyk',
  'rabbit': 'królik',

  // ---- scars (SCARS) ----
  'Small scar on the left ear': 'Mała blizna na lewym uchu',
  'Old scratch scar on the nose': 'Stara blizna po zadrapaniu na nosku',
  'Healed scar on the tail': 'Zagojona blizna na ogonie',
  'Scar on the right front paw': 'Blizna na prawej przedniej łapce',
  'Notch in the right ear': 'Mała szczerbka w prawym uchu',

  // ---- illnesses (ILLNESSES) ----
  // Names are forms that read the same as subject and object: "{n} ma
  // <b>przeziębienie</b>", "leczenie na: …". Hints follow a cat's name in
  // the nominative: "Mia ciągle kicha".
  'a cold': 'przeziębienie',
  'Achoo!': 'Apsik!',
  '*sniff sniff*': '*pociąga noskiem*',
  'keeps sneezing': 'ciągle kicha',
  'Temperature 39.7 °C: a fever and a runny nose. It is a cold.': 'Temperatura 39,7 °C: gorączka i cieknący nosek. To przeziębienie.',
  'Give the cough syrup': 'Podaj syrop na kaszel',
  'cough syrup': 'syrop na kaszel',

  'an upset tummy': 'rozstrój żołądka',
  '*hurk*': '*hyyk*',
  'blegh…': 'bleee…',
  'is throwing up': 'wymiotuje',
  'Gurgle gurgle: the tummy is upset.': 'Bul, bul, bul: brzuszek jest rozstrojony.',
  'Give the tummy pill': 'Podaj tabletkę na brzuszek',
  'tummy pills': 'tabletki na brzuszek',

  'an ear infection': 'zapalenie ucha',
  '*shake shake*': '*trzep trzep*',
  'mrrr…': 'mrrr…',
  'keeps shaking their head': 'ciągle potrząsa głową',
  'The ear is red and sore inside: an ear infection.': 'Ucho jest w środku czerwone i obolałe: to zapalenie ucha.',
  'Put in the ear drops': 'Wpuść krople do ucha',
  'ear drops': 'krople do uszu',

  'fleas': 'pchły',
  '*scratch scratch*': '*drap drap*',
  '*itch itch*': '*swędzi, swędzi*',
  'is scratching all the time': 'cały czas się drapie',
  'Fleas! Tiny jumping dots in the fur.': 'Pchły! Malutkie skaczące kropeczki w futerku.',
  'Scrub with flea shampoo': 'Umyj szamponem na pchły',

  'a sore paw': 'stłuczenie łapki',
  'mew…': 'miau…',
  '*limps*': '*kuleje*',
  'is limping': 'kuleje',
  'The front paw is swollen. It needs a bandage.': 'Przednia łapka jest spuchnięta. Trzeba ją zabandażować.',
  'Wrap the bandage': 'Owiń łapkę bandażem',

  'itchy eyes': 'swędzące oczy',
  '*rubs eyes*': '*trze oczka*',
  '*blink blink*': '*mrug mrug*',
  'keeps rubbing their eyes': 'ciągle trze oczy',
  'Red, watery eyes: an eye infection.': 'Czerwone, łzawiące oczy: to zapalenie oczu.',
  'Put in the eye drops': 'Wpuść krople do oczu',
  'eye drops': 'krople do oczu',

  'an allergic reaction': 'uczulenie',
  'mrrow…': 'mrrau…',
  'is itchy after eating': 'drapie się po jedzeniu',
  'Red, itchy skin: an allergic reaction to food.': 'Czerwona, swędząca skóra: to uczulenie na jedzenie.',
  'Give the allergy injection': 'Zrób zastrzyk na uczulenie',

  // ---- the vet's exam tools (VET_TOOLS) ----
  'Stethoscope': 'Stetoskop',
  'Listen to the heart': 'Posłuchaj serca',
  'Heart and tummy sound fine.': 'Serce i brzuszek brzmią dobrze.',
  'Thermometer': 'Termometr',
  'Take the temperature': 'Zmierz temperaturę',
  'Temperature 38.5 °C: normal.': 'Temperatura 38,5 °C: w normie.',
  'Ear light': 'Latarka do uszu',
  'Look in the ears': 'Zajrzyj do uszu',
  'The ears are clean.': 'Uszy są czyste.',
  'Eye torch': 'Latarka do oczu',
  'Check the eyes': 'Sprawdź oczy',
  'The eyes are bright and clear.': 'Oczy są błyszczące i czyste.',
  'Flea comb': 'Grzebień na pchły',
  'Comb the fur': 'Przeczesz futerko',
  'Clean fur: no fleas.': 'Czyste futerko: żadnych pcheł.',
  'Hands': 'Dłonie',
  'Feel the paws and skin': 'Pomacaj łapki i skórę',
  'Paws and skin feel fine.': 'Łapki i skóra są w porządku.',

  // ---- shop items (SHOP_ITEMS) ----
  'Chicken kibble': 'Chrupki z kurczakiem',
  'Salmon pâté': 'Pasztet z łososia',
  'Beef chunks': 'Kawałki wołowiny',
  'Grain-free turkey': 'Indyk bez zbóż',
  'Tuna flakes': 'Płatki z tuńczyka',
  'Duck & pea': 'Kaczka z groszkiem',
  'Rabbit stew': 'Gulasz z królika',
  'Round cushion': 'Okrągła poduszka',
  'Wicker basket': 'Wiklinowy koszyk',
  'Fluffy donut bed': 'Puchate legowisko-pączek',
  'Cosy igloo': 'Przytulne igloo',
  'Ball of yarn': 'Kłębek włóczki',
  'Bell ball': 'Piłeczka z dzwoneczkiem',
  'Toy mouse': 'Myszka-zabawka',
  'Catnip fish': 'Rybka z kocimiętką',
  'Feather wand': 'Wędka z piórkami',
  'Laser pointer': 'Wskaźnik laserowy',
  'Scratching post': 'Drapak',
  'Saves your sofa': 'Ratuje twoją kanapę',
  'Cat tree': 'Kocie drzewko',
  'For climbing': 'Do wspinania się',
  'Fish tank': 'Akwarium',
  'Cat TV': 'Kocia telewizja',
  'Crinkle tunnel': 'Szeleszczący tunel',
  'Zoom through it': 'Do śmigania na wylot',
  'Garden hammock': 'Hamak ogrodowy',
  'A sunny nap spot': 'Słoneczne miejsce na drzemkę',
  'Cat treats': 'Kocie przysmaki',
  'Catnip': 'Kocimiętka',
  'Collar with bell': 'Obroża z dzwoneczkiem',
  'Grooming brush': 'Szczotka do sierści',
  'Harness & leash': 'Szelki i smycz',
  // rooms the furniture goes in (SHOP_ITEMS `room`)
  'living room': 'salon',
  'kitchen': 'kuchnia',
  'bedroom': 'sypialnia',
  'garden': 'ogród',

  // ---- tricks (TRICKS): also shouted as commands, "Siad!" ----
  'Sit': 'Siad',
  'High five': 'Przybij piątkę',
  'Spin': 'Obrót',
  'Come when called': 'Do mnie',
  'Roll over': 'Turlaj się',
  'Beg': 'Proś',
  'Jump through a hoop': 'Skok przez obręcz',
  'Fetch': 'Aport',
  // The hand signal labels (SIGNALS in js/art.js) are in pl-misc.js with minigames.js.

  // ---- weekly missions (MISSIONS) ----
  'Teach your cat three new tricks': 'Naucz kota trzech nowych sztuczek',
  'Walk outside with your cat': 'Wyjdź z kotem na spacer',
  'Play with your cat three times in a day': 'Pobaw się z kotem trzy razy jednego dnia',
  'Pet your cat 5 times': 'Pogłaszcz kota 5 razy',
  'Brush your cat twice': 'Wyszczotkuj kota dwa razy',
  'Feed your cat on 5 different days': 'Nakarm kota w 5 różnych dniach',
  'Give a cat all three meals in one day, twice': 'Dwa razy daj kotu wszystkie trzy posiłki jednego dnia',
  'Give your cat 3 treats': 'Daj kotu 3 przysmaki',
  'Go on 3 walks with your cat': 'Idź z kotem na 3 spacery',
  'Play with your cat 10 times': 'Pobaw się z kotem 10 razy',
  'Let your cat explore 5 different things in the house': 'Pozwól kotu zbadać 5 różnych rzeczy w domu',
  'Show off a trick 3 times': 'Pokaż sztuczkę 3 razy',
  'Teach a cat one new trick': 'Naucz kota jednej nowej sztuczki',

  // ---- ages (js/cats.js) ----
  'Under 1 year (kitten)': 'Poniżej roku (kociak)',
  '{count} years': (p) => pn(p.count, 'rok', 'lata', 'lat'),
  'kitten': 'kociak',
  '{count} yrs': (p) => pn(p.count, 'rok', 'lata', 'lat'),

  // ---- text painted in pictures (js/art.js) ----
  'CAT FOOD': 'KARMA',
  'SHOP': 'SKLEP',
  'CATS': 'KOTY',
  'HEALTHY CATS': 'ZDROWE KOTY',
  'ARE HAPPY CATS': 'TO WESOŁE KOTY',
  'TOYS': 'ZABAWKI',
  'BOOKS': 'KSIĄŻKI',
  'XMAS': 'ŚWIĘTA',
};

// English entries that need plurals.
export const EN = {
  '{count} years': (p) => (p.count === 1 ? '1 year' : `${p.count} years`),
  '{count} yrs': (p) => (p.count === 1 ? '1 yr' : `${p.count} yrs`),
};
