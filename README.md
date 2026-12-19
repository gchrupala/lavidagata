# Kocie dni

A browser-based prototype of *The Game of Cat* (app name: **Kocie dni**), built as an installable PWA (Progressive Web App). It works offline once loaded and saves progress in the browser.

## Play

Serve the folder with any static web server, then open it in a browser:

```sh
python3 -m http.server 8000
# open http://localhost:8000
```

Service workers (offline mode and install) need `https://` or `localhost`, so opening `index.html` as a file won't work.

**Play online:** https://gchrupala.github.io/lavidagata/ (GitHub Pages).

**Install on a phone:** open that URL, then choose "Add to Home Screen" (iOS Safari) or "Install app" (Chrome/Edge).

**GitHub Pages setup:** Settings → Pages → Source "Deploy from a branch", branch `main`, folder `/ (root)`. No build step is needed; `.nojekyll` makes Pages serve the files as they are.

## What's in the prototype

- **Intro:** a misty white screen unravels to reveal the cat asylum.
- **Cat asylum:** walk past 14 caged cats of 14 breeds and many coats. Some hiss, some purr. Click a cat to zoom in and see bubbles with its age (0–12), name (or unnamed), race and personality. New cats arrive every two days.
- **More cats:** after day one the asylum is on the map. The house fits 2 cats at first; build more rooms to keep up to 6. Each cat has its own needs, tricks, health and vet visits. Pick a cat with the tabs under the house or by tapping it; cats also greet each other (a sniff, a head bump or the odd hiss).
- **Giving a cat back:** at the cat asylum, *Bring a cat back* lets you choose one of your cats and hand it to the keepers. You get no money back. The cat waits in a cage marked with a heart and can be adopted again. Your last cat has to stay (adopt another one first), and a cat that ran away to the lake has to be fetched first.
- **Dream cat:** the golden cage at the start of the asylum corridor. For €2,000 the keepers find a cat made to your wishes: breed, coat, eye colour (odd eyes too), sex, age (kitten to 14 years), size and personality, with a live preview, and you name it. Dream cats are healthy (low sick risk, no scars) and carry a ✦ tag in the Bag. You need room in the house.
- **Money:** €1,000 on day one plus €200 a day from your job, shown in the top-right corner. Cats cost under €900, and younger ones cost more.
- **Map:** your house, the vet, the supermarket and (after day one) the cat asylum and the lake. Each trip takes 20 game minutes. Around them: neighbours' cottages, a windmill, a playground, a park bench, a vegetable garden, a car driving between your house and the shop, a hot-air balloon, birds and butterflies. Tap the ginger cat, the windmill, the swings, the car or the balloon (or the snowman, in winter) and they react.
- **Day one, in order:** buy a cat → vet → take the cat home → supermarket (food, bed and toy are required) → home to put your stuff down.
- **Vet:** you help the vet with the tools (stethoscope, thermometer, otoscope, light, comb, hands), and each tool is animated on the cat. A check-up reports scars, how likely the cat is to get sick and when to come back, and gives you an allergy note. Check-ups are due every 15 days, with reminders in News and optional system notifications.
- **Sickness:** cats can catch a cold, an upset tummy, an ear infection, fleas, a sore paw or itchy eyes, or react to food they are allergic to. A sick cat shows it: it sneezes, throws up (and you clean the mess), shakes its head, scratches, limps or rubs its eyes, moves slowly, has a sick face and won't play, learn or go out. It gets worse every night.
- **Taking a sick cat to the vet:** possible at any time (the cat travels in its carrier), from the alert under the house, the cat's menu, the objective bar or the morning message. At the vet you find the illness with the right tool, then give the treatment yourself (tap to give syrup, pills or drops, put on a bandage, or scrub out the fleas). Most illnesses come with medicine to give at home once a day for 2 days, in a small timing game. Missing a dose can bring the illness back. If a cat gets very weak, there is an emergency vet visit (up to €120).
- **Home:** a house with a living room, kitchen, bedroom, bathroom (bathtub, sink, toilet paper the cats unroll, litter box, washing machine) and a garden (tree with birds, bird bath, flower bed, sunny patio, hammock, gate). Walk through it by swiping, scrolling or using the room tabs. The cats roam and act on their own, depending on personality: shy cats hide and need trust before they play; brave or curious cats explore and knock the vase off the shelf.
- **Upgrading the house:** use *Build a new room* (under the house, in the Bag, or when you try to adopt with a full house). Pick a blueprint: playroom (€350: climbing wall, ball pit, cat wheel, dangling mouse), sunroom (€500: daybed, bird feeder, lemon tree, fern), attic loft (€650: high beam, rope ladder, trunk, boxes, cushions) or library (€800: bookshelves, fireplace, armchair, globe). Each room makes space for one more cat. The new room appears between the bathroom and the garden as a building site: help the builder by tapping each nail twice. When it is done the scaffold comes down, confetti falls, and the cats go to explore it. Saves that already had more than 2 cats get the rooms they need for free.
- **Objects:** tap things in the house (sofa, window, plant, shelf, toys, cupboard, bowls, table, fridge, beds, box, wardrobe, bathroom and garden things, and any furniture you bought) to let the selected cat use them, or to do a care task such as filling the bowls.
- **Actions you see happen:** food and water are poured into the bowls and the cat walks over to eat; treats are tossed; catnip gives zoomies; tidying shows a broom; walks show the cat on a leash outside with a small event (a butterfly, a bird, flowers).
- **Mini-games:**
  - *Teach a trick* (8 tricks, from Sit to Fetch): watch the hand signals, repeat them, then press **Praise** at the moment the cat does the trick. Praising the wrong thing sets it back. Each trick needs several good repetitions over one or more sessions (4 sessions per cat a day); treats help.
  - *Play:* move a toy (drag on a phone) and keep it low so the cat chases and pounces.
  - *Pet* and *brush:* stroke slowly; most cats like the head and dislike belly rubs or fast strokes.
  - *Medicine:* give the dose when the wriggling cat's face is in the ring.
- **Supermarket:** aisles for food (7 kinds), beds, toys, cat furniture (scratching post, cat tree, fish tank, crinkle tunnel) and extras (treats, catnip, collar with bell, brush, harness). Items fly into the basket, and you get a receipt. Furniture appears in the house and the cats use it.
- **Day clock:** each day runs from 7:00 to bedtime at 22:00. One real second is one game minute while you are home, and each action takes some game time. **Wait** skips to the next meal time.
- **Meals:** every cat needs food and water three times a day: breakfast (7–11), lunch (12–16) and dinner (17–22). Only one portion per meal time: a cat that already ate this meal refuses more, and you cannot feed outside meal times. A missed meal costs health, happiness and trust overnight. A cat that arrives during the day only needs the meals still to come.
- **Daily care:** play with every cat every day, and scoop the litter box (cats won't use a dirty one, and it can smell up the house).
- **Losing trust:** tapping, petting or training a cat too often annoys it (an angry mark appears); keep going and it hisses, hides and trusts you less. Waking a sleeping cat, serving food it is allergic to, ignoring meals, and frightening it at the lake also cost trust.
- **Running away:** now and then a cat jumps over the garden gate and runs off to the lake. Shy, brave and aggressive cats do it most; trust makes it rarer. Tap the cat on its way to the gate to stop it. At the lake you find it hunting fish, stalking ducks, chasing frogs or butterflies, sitting on the jetty, up the willow tree, asleep in an old rowing boat, or on a log drifting away (hurry!): hold **Sneak** while it is busy and freeze when it looks up, call it, or shake the treat bag. A cat left at the lake comes home hungry and upset the next morning. While you sneak up, a dog may run past and scare the cat, the ducks may start a squabble, or a fisherman may toss the cat a fish: use the moment.
- **The lake:** also a place to visit for fun. *Skip stones* (throw when the marker is in the green; your record is kept), *go fishing* from the jetty (wait until the float is pulled right under, then reel in; up to 5 fish a day, each goes in the treat jar, and sometimes you pull out a boot or a message in a bottle), *feed the ducks*, and pick up things that glitter on the shore for a collection of 12 lake treasures (a full collection pays €100). Herons, swans, duck families, a turtle, dragonflies, butterflies, a kingfisher and a fisherman in his boat come and go, and most of them react when you tap them; the fisherman gives you a fish once a day. The sky follows the clock: morning mist, sunset, and a moon, stars and fireflies in the evening, with the odd summer shower and rainbow.
- **Message in a bottle:** a bottle may float by on the lake, wash up on the shore or end up on your fishing line. Four in five carry a real call for help (the first one always does): someone is stranded on the little island, or a cat is. The people: Captain Bartek, Professor Zofia, Grandma Hela and her cat Pierożek, the pirate twins Ola and Antek, the singer Lola Star, Uncle Rysio the camper, The Great Bolko (a magician whose trick went wrong), Mr. Zdzisław the postman and Scout Kuba. Each can be rescued once. The island appears on the lake and an SOS badge on the map. Row out by tapping the left and right oars in turn (the same oar twice turns the boat in a circle, and the current and the odd wave push you back), pick them up and row home. The people reward you with money, and some bring gifts: a toy mouse, a garden hammock, a parcel of cat food (these go in your bag), catnip or treats. Grandma Hela also offers a kitten, and a rescued cat can come home with you, or wait for free at the cat asylum if your house is full.
- **Seasons and weather:** the game follows the real calendar. When it is winter outside it is winter in the game: snow on the map, the lake, the garden and the view from the windows, bare trees, a snowman on the map, no frogs, butterflies, dragonflies or turtles, and snow flurries instead of summer showers. Spring brings blossom and petals, summer green trees with apples, autumn orange trees and falling leaves. Each day has its own weather (snow, rain or clear), the same all day; snow is likeliest in winter and rain in autumn. Seasons are flipped for time zones south of the equator. For testing, add `?season=winter` (or spring, summer, autumn) and `?weather=snow` (or rain, clear) to the address.
- **Phones:** the house, the lake and the vet's table stay on screen while you tap the buttons, so you can watch each action happen. Held upright, the picture is on top and only the panel of buttons under it scrolls; on its side, the panel is on the right, the tabs move to a rail on the left and the header fits on one row. The care buttons come first, above the meal times and the stats. Tablets and desktops keep the big house with the buttons under it, and the page scrolls.
- **Languages:** English and Polish. The game picks Polish when the browser is set to Polish; switch on the first screen or in the Bag. Cats are female or male (shown with ♀/♂), which the Polish texts need.
- **Your look:** the owner is a girl by default. Tap the face next to your money (or use the Bag) to open the look editor: 24 hairstyles, 13 faces, 11 kinds of glasses (from round to swim goggles, a hero mask and an eye patch), 20 tops (a dress, a ball gown and a wizard robe among them) with 18 patterns and prints, 16 bottoms (skirts, tartan, tutu, stripy tights, trousers, cargo trousers, joggers, culottes, leggings, shorts, dungarees), 15 kinds of shoes (roller skates and bare feet too), 26 hats and hair things, 9 things to wear round your neck, 8 things on your back (a cape, wings, a backpack, a cat tail, a parrot) and 10 things to hold, colour swatches for every part plus a picker for any colour, and a *Surprise me* button. Costumes come in pieces you can mix: a pirate (pirate hat or scarf, eye patch, pirate coat, ragged trousers, parrot, toy sword), an artist (beret, painter's smock, paint splats, paintbrush), a chef (chef's hat, chef's jacket, checked trousers, wooden spoon), a wizard (wizard hat, wizard robe, little stars, pointy shoes, magic wand), a doctor (doctor's coat, stethoscope), a cowboy, a sailor, a clown, a bee, a fairy, an angel, a superhero (cape, hero mask) and a pop star (microphone). Hair always stays behind the body (a side braid goes over the shoulder).
- **Time:** a new game day starts on each real calendar day. The **Sleep** button also starts the next day, so you can test without waiting. Cats age one year every 30 days and sometimes get sick. On a cat's birthday, confetti falls and a birthday card with a cake and a party hat appears.
- **Weekly missions:** a new list every week. Week 1 is always: teach three tricks, walk outside, play three times in a day. Other weeks pick 3 missions from a pool.

### Prototype assumptions (not in the design document)

- 2 cats in the starting house, up to 6 with all four extra rooms. "New game" is in the Bag.
- Check-ups and treatment are free; only the emergency visit costs money. Each completed mission pays €50.
- Feeding food or treats that contain one of the cat's allergens lowers its health and trust and can make it sick. The cat then refuses that food.
- Extras in the shop: treats (help with training), catnip, a collar, a grooming brush, and a harness and leash (needed for walks).
- Trust grows as you interact with a cat and makes every personality more willing over time.
- Exploring objects makes the cat happier. A weekly mission can ask you to let the cat explore 5 different things, catch fish, find lake treasures or skip a stone 5 times.
- Saves from the one-cat version are converted automatically.

## Code

Plain HTML, CSS and JavaScript modules. There are no dependencies and no build step. Most art is procedural SVG; the intro, the cat asylum, the vet clinic and the supermarket use painted backgrounds from `img/`.

| File | Purpose |
| --- | --- |
| `index.html`, `styles.css` | App shell and styles |
| `js/main.js` | Scenes (asylum, map, vet, shop, house, lake), house layout and room building, day clock, clickable objects, cat behaviour, annoyance and escapes, player actions, birthdays, look editor |
| `js/minigames.js` | Mini-games: trick training, play, petting and brushing, medicine, vet tools and treatment |
| `js/lake.js`, `js/lake-art.js` | The lake: rescuing runaway cats, stone skipping, fishing, ducks, shore treasures, the message in a bottle and the island rescue, animals and the sky by time of day |
| `js/season.js` | The season and the day's weather from the real date, and the falling snow, rain, leaves and petals |
| `js/i18n.js`, `js/lang/` | Translations: `t()` looks up the English text in the Polish dictionaries (`pl-*.js`); entries can be functions for plurals and the cat's sex |
| `js/ui.js` | Shared UI helpers: modals, toasts, scene timers, floating effects, confetti |
| `js/state.js` | Save/load (with migration of old saves), day clock and meal times, daily simulation, sickness, escapes, missions |
| `js/cats.js` | Cat generation and procedural SVG drawing: sitting (with moods, including sick), walking (side view) and curled up asleep, with collars and bandages |
| `js/art.js` | Icons, furniture, decorations, shop items, vet tools, hand signals, people, the customisable owner, buildings, bathroom, garden, extra rooms (playroom, sunroom, attic, library), scaffold, cake, lake scenery (SVG with gradients) |
| `js/data.js` | Rules, breeds, coats, personalities, illnesses, vet tools, shop items, buildable rooms, tricks, missions |
| `img/` | Painted backgrounds (generated with an image model): intro, cat asylum, vet clinic, supermarket banner |
| `manifest.webmanifest`, `sw.js`, `icons/` | PWA manifest, offline service worker, app icons |

When you change files, bump `VERSION` in `sw.js` so installed copies pick up the update (and add new files to its `ASSETS` list).

To add or change text, write it in English and wrap it in `t()`; add the Polish to the matching `js/lang/pl-*.js` file, keyed by the exact English text. Keep cat names in the nominative in Polish, use `sx()` for words that depend on the cat's sex, and avoid the past tense for the player (their sex is unknown).
