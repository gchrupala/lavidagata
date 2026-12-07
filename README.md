# The Game of Cat

A browser-based prototype of *The Game of Cat*, built as an installable PWA (Progressive Web App). It works offline once loaded and saves progress in the browser.

## Play

Serve the folder with any static web server, then open it in a browser:

```sh
python3 -m http.server 8000
# open http://localhost:8000
```

Service workers (offline mode and install) need `https://` or `localhost`, so opening `index.html` as a file won't work.

**Install on a phone:** open the hosted URL, then choose "Add to Home Screen" (iOS Safari) or "Install app" (Chrome/Edge).

**Host on GitHub Pages:** in the repository go to Settings → Pages, deploy from the branch, root folder. No build step is needed.

## What's in the prototype

- **Intro:** a misty white screen unravels to reveal the cat asylum.
- **Cat asylum:** walk past 10 caged cats of different sizes, breeds and coats. Some hiss, some purr. Click a cat to zoom in and see bubbles with its age (0–12), name (or unnamed), race and personality.
- **Money:** €1,000 on day one plus €200 a day from your job, shown in the top-right corner. Cats cost under €900, and younger ones cost more.
- **Map:** three places: your house, the vet and the supermarket.
- **Day one, in order:** buy a cat → vet → take the cat home → supermarket (food, bed and toy are required) → home to put your stuff down.
- **Vet:** reports scars, how likely the cat is to get sick and when to come back. It also gives you an allergy note. Check-ups are due every 15 days, with reminders in News and optional system notifications. The vet treats sickness.
- **Home:** the cat explores and acts on its own, depending on its personality. Shy cats hide and need trust before they play. Brave or curious cats explore and knock the vase off the shelf.
- **Daily care:** play, food and water every day. Skipping them costs health, happiness and trust.
- **Time:** a new game day starts on each real calendar day. The **Sleep** button also starts the next day, so you can test without waiting. The cat ages one year every 30 days and sometimes gets sick.
- **Weekly missions:** a new list every week. Week 1 is always: teach three tricks, walk outside, play three times in a day. Other weeks pick 3 missions from a pool.

### Prototype assumptions (not in the design document)

- One cat per game. "New game" is in the Bag.
- Vet visits are free. Each completed mission pays €50.
- Feeding food or treats that contain one of the cat's allergens lowers its health and can make it sick.
- Extras in the shop: treats (help with training), a grooming brush, and a harness and leash (needed for walks).
- Trust grows as you interact with the cat and makes every personality more willing over time.

## Code

Plain HTML, CSS and JavaScript modules. There are no dependencies and no build step.

| File | Purpose |
| --- | --- |
| `index.html`, `styles.css` | App shell and styles |
| `js/main.js` | Scenes (asylum, map, vet, shop, home), UI and player actions |
| `js/state.js` | Save/load, daily simulation, missions |
| `js/cats.js` | Cat generation and procedural SVG drawing |
| `js/art.js` | Icons, furniture, shop items and buildings (SVG) |
| `js/data.js` | Rules, breeds, coats, personalities, shop items, tricks, missions |
| `manifest.webmanifest`, `sw.js`, `icons/` | PWA manifest, offline service worker, app icons |

When you change files, bump `VERSION` in `sw.js` so installed copies pick up the update.
