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
- **More cats:** after day one the asylum is on the map. You can keep up to 4 cats. Each cat has its own needs, tricks, health and vet visits. Pick a cat with the tabs under the house or by tapping it; cats also greet each other (a sniff, a head bump or the odd hiss).
- **Money:** €1,000 on day one plus €200 a day from your job, shown in the top-right corner. Cats cost under €900, and younger ones cost more.
- **Map:** your house, the vet, the supermarket and (after day one) the cat asylum.
- **Day one, in order:** buy a cat → vet → take the cat home → supermarket (food, bed and toy are required) → home to put your stuff down.
- **Vet:** you help the vet with the tools (stethoscope, thermometer, otoscope, light, comb, hands), and each tool is animated on the cat. A check-up reports scars, how likely the cat is to get sick and when to come back, and gives you an allergy note. Check-ups are due every 15 days, with reminders in News and optional system notifications.
- **Sickness:** cats can catch a cold, an upset tummy, an ear infection, fleas, a sore paw or itchy eyes, or react to food they are allergic to. A sick cat shows it: it sneezes, throws up (and you clean the mess), shakes its head, scratches, limps or rubs its eyes, moves slowly, has a sick face and won't play, learn or go out. It gets worse every night.
- **Taking a sick cat to the vet:** possible at any time (the cat travels in its carrier), from the alert under the house, the cat's menu, the objective bar or the morning message. At the vet you find the illness with the right tool, then give the treatment yourself (tap to give syrup, pills or drops, put on a bandage, or scrub out the fleas). Most illnesses come with medicine to give at home once a day for 2 days, in a small timing game. Missing a dose can bring the illness back. If a cat gets very weak, there is an emergency vet visit (up to €120).
- **Home:** a house with a living room, kitchen and bedroom. Walk through it by swiping, scrolling or using the room tabs. The cats roam and act on their own, depending on personality: shy cats hide and need trust before they play; brave or curious cats explore and knock the vase off the shelf.
- **Objects:** tap things in the house (sofa, window, plant, shelf, toys, cupboard, bowls, table, fridge, beds, box, wardrobe, and any furniture you bought) to let the selected cat use them, or to do a care task such as filling the bowls.
- **Actions you see happen:** food and water are poured into the bowls and the cat walks over to eat; treats are tossed; catnip gives zoomies; tidying shows a broom; walks show the cat on a leash outside with a small event (a butterfly, a bird, flowers).
- **Mini-games:**
  - *Teach a trick* (8 tricks, from Sit to Fetch): watch the hand signals, repeat them, then press **Praise** at the moment the cat does the trick. Praising the wrong thing sets it back. Each trick needs several good repetitions over one or more sessions (4 sessions per cat a day); treats help.
  - *Play:* move a toy (drag on a phone) and keep it low so the cat chases and pounces.
  - *Pet* and *brush:* stroke slowly; most cats like the head and dislike belly rubs or fast strokes.
  - *Medicine:* give the dose when the wriggling cat's face is in the ring.
- **Supermarket:** aisles for food (7 kinds), beds, toys, cat furniture (scratching post, cat tree, fish tank, crinkle tunnel) and extras (treats, catnip, collar with bell, brush, harness). Items fly into the basket, and you get a receipt. Furniture appears in the house and the cats use it.
- **Daily care:** play, food and water for every cat every day. Skipping them costs health, happiness and trust.
- **Time:** a new game day starts on each real calendar day. The **Sleep** button also starts the next day, so you can test without waiting. Cats age one year every 30 days and sometimes get sick.
- **Weekly missions:** a new list every week. Week 1 is always: teach three tricks, walk outside, play three times in a day. Other weeks pick 3 missions from a pool.

### Prototype assumptions (not in the design document)

- Up to 4 cats per game. "New game" is in the Bag.
- Check-ups and treatment are free; only the emergency visit costs money. Each completed mission pays €50.
- Feeding food or treats that contain one of the cat's allergens lowers its health and can make it sick.
- Extras in the shop: treats (help with training), catnip, a collar, a grooming brush, and a harness and leash (needed for walks).
- Trust grows as you interact with a cat and makes every personality more willing over time.
- Exploring objects makes the cat happier. A weekly mission can ask you to let the cat explore 5 different things.
- Saves from the one-cat version are converted automatically.

## Code

Plain HTML, CSS and JavaScript modules. There are no dependencies and no build step.

| File | Purpose |
| --- | --- |
| `index.html`, `styles.css` | App shell and styles |
| `js/main.js` | Scenes (asylum, map, vet, shop, house), clickable objects, cat behaviour and player actions |
| `js/minigames.js` | Mini-games: trick training, play, petting and brushing, medicine, vet tools and treatment |
| `js/ui.js` | Shared UI helpers: modals, toasts, scene timers, floating effects |
| `js/state.js` | Save/load (with migration of old saves), daily simulation, sickness, missions |
| `js/cats.js` | Cat generation and procedural SVG drawing: sitting (with moods, including sick), walking (side view) and curled up asleep, with collars and bandages |
| `js/art.js` | Icons, furniture, decorations, shop items, vet tools, hand signals, people, buildings and map scenery (SVG with gradients) |
| `js/data.js` | Rules, breeds, coats, personalities, illnesses, vet tools, shop items, tricks, missions |
| `manifest.webmanifest`, `sw.js`, `icons/` | PWA manifest, offline service worker, app icons |

When you change files, bump `VERSION` in `sw.js` so installed copies pick up the update.
