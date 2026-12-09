// Polish translations, keyed by the English text. See js/i18n.js.
// Covers js/state.js (morning messages, news), js/minigames.js and index.html.
import { pn, sx } from './grammar.js';

export default {
  // ---- index.html -----------------------------------------------------------
  'Map': 'Mapa',
  'Missions': 'Misje',
  'Bag': 'Torba',
  'News': 'Wiadomości',
  'Change your look': 'Zmień wygląd',
  'Money': 'Pieniądze',
  'Language': 'Język',

  // ---- state.js: news and morning messages ------------------------------------
  'Your house grew to fit all your cats: you now have a {rooms}.': 'Twój dom się powiększył, żeby zmieściły się wszystkie twoje koty. Nowe w domu: {rooms}.',
  ' and a ': ' i ',
  'Mission complete: {mission} (+{money})': 'Misja wykonana: {mission} (+{money})',
  '{count} meals': (p) => pn(p.count, 'posiłek', 'posiłki', 'posiłków'),
  'water {count} times': (p) => `woda (${pn(p.count, 'raz', 'razy', 'razy')})`,
  'play time': 'zabawa',
  '{n} missed {list} yesterday.': (p) => `Wczoraj ${p.n} ${sx(p, 'nie dostała', 'nie dostał')} wszystkiego. Zabrakło: ${p.list}.`,
  '{n} came home in the night, wet, muddy and hungry.': (p) => `${p.n} ${sx(p, 'wróciła', 'wrócił')} w nocy do domu — ${sx(p, 'mokra, ubłocona i głodna', 'mokry, ubłocony i głodny')}.`,
  'Your job paid {money}.': 'Wypłata z pracy: {money}.',
  'Happy birthday! {n} is now {count} years old.': (p) => `Wszystkiego najlepszego! ${p.n} ma już ${pn(p.count, 'rok', 'lata', 'lat')}.`,
  'The litter box is dirty. The cats are not happy about it.': 'Kuweta jest brudna. Koty wcale nie są z tego zadowolone.',
  'A new cat has arrived at the cat asylum.': 'Do schroniska trafił nowy kot.',
  'A new week: your mission list has been updated.': 'Nowy tydzień — masz nową listę misji.',
  'Week {week}: new missions are available.': 'Tydzień {week}: czekają nowe misje.',
  'medicine': 'lekarstwo',
  '{n} missed their {meds} and is sick again.': (p) => `${p.n} ${sx(p, 'nie dostała', 'nie dostał')} na czas lekarstwa: ${p.meds}. Znowu ${sx(p, 'jest chora', 'jest chory')}.`,
  "Don't forget {n}'s {meds} today.": '{n} potrzebuje dziś lekarstwa: {meds}. Nie zapomnij!',
  'Emergency! {n} collapsed in the night from {ill}. The vet treated {n} and sent a bill of {money}.': (p) => `Na pomoc! W nocy ${p.n} ${sx(p, 'zasłabła', 'zasłabł')}. Powód: ${p.ill}. Weterynarz zajął się ${sx(p, 'nią', 'nim')} i przysłał rachunek na ${p.money}.`,
  "{n} is very sick with {ill} and can't get up. Go to the vet now!": (p) => `${p.n} jest bardzo ${sx(p, 'chora', 'chory')} (${p.ill}) i nie może wstać. Szybko idź do weterynarza!`,
  '{n} still {hint}. Take {n} to the vet.': (p) => `${p.n} nadal ${p.hint}. Zabierz ${sx(p, 'ją', 'go')} do weterynarza.`,
  '{n} seems unwell: {n} {hint}. Take {n} to the vet.': (p) => `${p.n} chyba źle się czuje: ${p.hint}. Zabierz ${sx(p, 'ją', 'go')} do weterynarza.`,
  "Reminder: {n}'s vet check-up is tomorrow (day {day}).": 'Przypomnienie: {n} ma jutro badanie kontrolne u weterynarza (dzień {day}).',
  "{n}'s vet check-up is due today.": '{n} ma dziś badanie kontrolne u weterynarza.',
  "{n}'s vet check-up is {count} days overdue.": (p) => `${p.n} ${sx(p, 'miała', 'miał')} mieć badanie kontrolne ${pn(p.count, 'dzień', 'dni', 'dni')} temu. Czas iść do weterynarza!`,
  '{n} still needs a first check-up at the vet.': '{n} wciąż czeka na pierwsze badanie kontrolne u weterynarza.',
  '{n} is very weak. Care for them and visit the vet.': (p) => `${p.n} jest bardzo ${sx(p, 'słaba', 'słaby')}. Zaopiekuj się ${sx(p, 'nią', 'nim')} i idź do weterynarza.`,

  // ---- minigames.js: shared ---------------------------------------------------
  'Stop': 'Zakończ',
  'Done': 'Gotowe',

  // ---- minigames.js: teaching tricks ------------------------------------------
  // Hand signals (labels from art.js).
  'Point up': 'W górę',
  'Point down': 'W dół',
  'Circle': 'Kółko',
  'Open hand': 'Otwarta dłoń',
  // What the cat does instead of the trick (speech bubble, then the noun used in sentences).
  '*licks paw*': '*liże łapkę*',
  '*flops down*': '*kładzie się*',
  '*wanders off*': '*odchodzi*',
  '*yaaawn*': '*ziiiew*',
  '*just sits*': '*po prostu siedzi*',
  'licking a paw': 'lizanie łapki',
  'flopping down': 'kładzenie się',
  'wandering off': 'odchodzenie',
  'yawning': 'ziewanie',
  'just sitting there': 'samo siedzenie',
  'Teach {n}: {trick}': '{n} uczy się: {trick}',
  'Learned': 'Postęp',
  'Focus': 'Skupienie',
  'Reward with treats <span class="muted">({count} left)</span>': 'Nagradzaj przysmakami <span class="muted">(zostało: {count})</span>',
  'Tip: treats from the supermarket make cats keener.': 'Wskazówka: przysmaki z supermarketu zachęcają koty do nauki.',
  'Praise!': 'Pochwal!',
  'none': 'brak',
  'Watch the hand signals for <b>{trick}</b>…': 'Patrz uważnie na gesty: <b>{trick}</b>…',
  'Your turn: give the same signals, in the same order.': 'Teraz ty: pokaż te same gesty w tej samej kolejności.',
  'Watch {n} closely and press <b>Praise!</b> the moment {n} does the trick.': 'Patrz uważnie! Kiedy {n} zrobi sztuczkę, od razu naciśnij <b>Pochwal!</b>',
  'Too early!': 'Za wcześnie!',
  'Too slow!': 'Za późno!',
  'Praise {n} right <i>while</i> {n} does the trick.': 'Chwal <i>w chwili</i>, gdy {n} robi sztuczkę.',
  "Good: you didn't praise {n} for {what}.": (p) => `Dobrze! ${p.n} nie ${sx(p, 'dostała', 'dostał')} pochwały za ${p.what}.`,
  '<b>{n} learned {trick}!</b>': (p) => `<b>${p.n} ${sx(p, 'nauczyła', 'nauczył')} się sztuczki: ${p.trick}!</b>`,
  '*yawn*': '*ziew*',
  '{n} has had enough for now. Progress so far: <b>{reps}/{total}</b>. Try again later!': '{n} ma na razie dość. Postęp: <b>{reps}/{total}</b>. Spróbuj później!',
  "That's not the right signal. {n} looks confused.": 'To nie ten gest. {n} nie wie, o co chodzi.',
  'Too early! Wait until the cat does something.': 'Za wcześnie! Poczekaj, aż kot coś zrobi.',
  'Yes! Good {n}!': 'Tak! Brawo, {n}!',
  'Yes! Good {n}! Here is a treat.': 'Tak! Brawo, {n}! Masz przysmak.',
  'Oops! You praised {n} for {what}. Now {n} is mixed up.': (p) => `Ups! ${p.n} ${sx(p, 'dostała', 'dostał')} pochwałę za ${p.what}. Teraz wszystko ${sx(p, 'jej', 'mu')} się pomieszało.`,

  // ---- minigames.js: play -----------------------------------------------------
  'Playtime with {n}': 'Czas na zabawę: {n}',
  'Catches <b class="catches">0</b>/{goal}': 'Złapane <b class="catches">0</b>/{goal}',
  'Interest': 'Zainteresowanie',
  'Move the toy around (drag it on a phone). Wiggle it near the floor so {n} can pounce!': (p) => `Ruszaj zabawką (na telefonie przeciągaj palcem). Machaj nią nisko przy podłodze, żeby ${p.n} ${sx(p, 'mogła', 'mógł')} skoczyć!`,
  'Got it!': 'Mam!',
  'mrrow!': 'mrrau!',
  '<b>What a game!</b> {n} is tired and happy.': (p) => `<b>Ale zabawa!</b> ${p.n} jest ${sx(p, 'zmęczona i szczęśliwa', 'zmęczony i szczęśliwy')}.`,
  'missed!': 'pudło!',
  '{n} is watching… keep the toy moving to get {n} interested.': (p) => `${p.n} patrzy… Ruszaj zabawką, żeby ${sx(p, 'ją', 'go')} zaciekawić.`,
  'Time for a rest.': 'Czas na odpoczynek.',

  // ---- minigames.js: petting and brushing -------------------------------------
  'Brush {n}': 'Szczotkowanie: {n}',
  'Pet {n}': 'Głaskanie: {n}',
  'Shiny coat': 'Lśniące futerko',
  'Happy cat': (p) => sx(p, 'Zadowolona kotka', 'Zadowolony kot'),
  "Press and drag slowly over {n}'s fur. Most cats love head and chin scratches.": 'Naciśnij i powoli przesuwaj po futerku. Większość kotów uwielbia drapanie po główce i pod bródką.',
  'Gently! Slow strokes feel nicer.': 'Delikatnie! Powolne ruchy są przyjemniejsze.',
  'Too rough!': 'Za mocno!',
  'Not the belly!': 'Nie po brzuszku!',
  '{n} is purring. Keep going!': '{n} mruczy. Tak trzymaj!',
  "<b>{n}'s coat is soft and shiny!</b>": '<b>{n} ma teraz miękkie, lśniące futerko!</b>',
  '<b>{n} loved that!</b>': (p) => `<b>${p.n} ${sx(p, 'była zachwycona', 'był zachwycony')}!</b>`,
  '<b>Ouch! {text}</b> {n} swatted your hand.': (p) => `<b>Au! ${p.text}</b> ${p.n} ${sx(p, 'trzepnęła', 'trzepnął')} cię łapą.`,

  // ---- minigames.js: medicine -------------------------------------------------
  'Give {n} the {meds}': '{n}: czas na lekarstwo ({meds})',
  "{n} keeps wriggling. Press <b>Give</b> when {n}'s face is inside the ring. {count} doses left in the course.": (p) => `${p.n} ciągle się wierci. Naciśnij <b>Podaj</b>, kiedy ${sx(p, 'jej', 'jego')} pyszczek będzie w kółku. Do końca kuracji: ${pn(p.count, 'dawka', 'dawki', 'dawek')}.`,
  'Give {meds}': 'Podaj: {meds}',
  '<b>Gulp!</b> {n} took the {meds}.': (p) => `<b>Glup!</b> ${p.n} ${sx(p, 'dostała', 'dostał')} lekarstwo (${p.meds}).`,
  '{n} ran off. Try again in a little while.': (p) => `${p.n} ${sx(p, 'uciekła', 'uciekł')}. Spróbuj za chwilę.`,
  'Missed! {n} wriggled away. Wait for the right moment.': (p) => `Pudło! ${p.n} ${sx(p, 'wywinęła', 'wywinął')} się. Poczekaj na dobry moment.`,

  // ---- minigames.js: vet treatments -------------------------------------------
  '<b>{verb}:</b> tap the glowing spot {count} more times.': (p) => `<b>${p.verb}:</b> stuknij w świecące miejsce jeszcze ${p.count > 1 ? pn(p.count, 'raz', 'razy', 'razy') : 'raz'}.`,
  '<b>{verb}:</b> tap the glowing spot.': '<b>{verb}:</b> stuknij w świecące miejsce.',
  '<b>{verb}:</b> press and scrub all over the cat.': '<b>{verb}:</b> przytrzymaj i szoruj całe futerko.',
};

// English entries that need plurals.
export const EN = {
  '{count} meals': (p) => (p.count === 1 ? '1 meal' : `${p.count} meals`),
  'water {count} times': (p) => (p.count === 1 ? 'water 1 time' : `water ${p.count} times`),
  'Happy birthday! {n} is now {count} years old.': (p) => `Happy birthday! ${p.n} is now ${p.count} year${p.count === 1 ? '' : 's'} old.`,
  "{n}'s vet check-up is {count} days overdue.": (p) => `${p.n}'s vet check-up is ${p.count} day${p.count === 1 ? '' : 's'} overdue.`,
  "{n} keeps wriggling. Press <b>Give</b> when {n}'s face is inside the ring. {count} doses left in the course.": (p) => `${p.n} keeps wriggling. Press <b>Give</b> when ${p.n}'s face is inside the ring. ${p.count} dose${p.count === 1 ? '' : 's'} left in the course.`,
  '<b>{verb}:</b> tap the glowing spot {count} more times.': (p) => `<b>${p.verb}:</b> tap the glowing spot ${p.count > 1 ? `${p.count} more times` : 'once more'}.`,
};
