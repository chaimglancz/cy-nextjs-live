# Plan: Stars and Moon pages

Goal: build pages about stars and the moon on this site, to show a friend.
Next step: the developer will say what to change next.

## The site
- Folder: dev2 / cy-nextjs-live (this folder). This is the real one.
- Online: cy-nextjs-live.vercel.app
- Code on GitHub: chaimglancz/cy-nextjs-live (branch main)
- Vercel puts it online by itself after every push (about 40 seconds).
- Supabase keys are in `.env.local`. Not on GitHub, and that is right.

## How we work (for a new chat)
- Run the site on this computer: the learning folder has `.claude/launch.json`, name `cy-nextjs-live`
  (runs `npm run dev` here, at localhost:3000). Page: localhost:3000/cy-sun-moon-sky
  If another chat already runs it, just open localhost:3000 in the browser pane.
- Test every change in the browser: wide screen (1280x720) and phone size (375 wide).
  Also check the developer's own screen size (about 1098x686). Check the console has no errors.
- Reload trick (only for testing): add `?r=<number>` to the address, so the page really loads fresh.
  Visitors never need it.
- The small "N" badge at the bottom left only shows on this computer, not online.
- Push only when the developer says yes. Show the file list first and wait.
- After a push, open the live page and check it shows the new version.
- Offline copy: `sun-moon-sky-offline.html` in the learning folder (one file, works with no internet).
  EVERY change to the sky page must also remake this file. How (made 30-Nov):
  1. A small build folder (in Claude's scratch area) with: next.config.mjs (output 'export',
     experimental.externalDir), tailwind.config.js (content = the real cy-sun-moon-sky.js), postcss, styles.css,
     pages/_app.js, pages/index.js (`export { default } from 'C:/dev2/cy-nextjs-live/pages/cy-sun-moon-sky.js'`),
     and a node_modules shortcut (junction) to this folder's node_modules.
  2. Build there: `node node_modules/next/dist/bin/next build --webpack`. It makes an `out` folder.
  3. A small node script puts the CSS and every script from `out` inside index.html (scripts at the end of
     the body; use a function in replace() so "$" signs in the code stay as they are). Save as the offline file.
  4. Test: hidden Edge (`msedge --headless=new --screenshot`) on the file, 1280x720. The browser pane can't run local files.

## Last push
- 30-Nov-2026: "Added planets, stars and city picker." (commit 00dcb7e). All 4 files:
  cy-sun-moon-sky.js, data/cy-stars.js, PLAN.md, family-tree-editable.js (the developer said push all).
  Right after the push the live page still showed the old version (Vercel still building). Check it first.

## Files
- `pages/cy-sun-moon-sky.js` - the sky page.
- `data/cy-stars.js` - 940 stars (from stardata.csv, brighter than 4.5, plus every star in a line),
  all constellation lines (cyStarLines), and the hand-picked main lines (cyMainLines).
  Made with small scripts from the stars folder. To remake it, the scripts read stardata.csv and constellationship.fab.

## The sky page (ONLINE)
Real sun, moon, planets and stars. Starts at the real date and hour (Eastern time).

City: dropdown under the buttons, Toronto (43.65 N, 79.38 W) or New York (40.71 N, 74.01 W).
Every view follows the city (cySky.cyLat, cySky.cyCityName).

Wide screen layout: built at 1280x720, then shrunk or grown to fit any window (no overlap, no scrolling).
- Very top (middle): "Press the arrows ← → to move the time, and see how everything moves."
- Top left: day view (big).
- Top middle: the city map, then the small Equator map with the numbers under it.
- Top right: date, buttons, city dropdown.
- Bottom left: Earth box. Bottom right: Planets box.
Phone: note, city map, Equator map + numbers, day view, Planets box, Earth box, then a bar of buttons at the bottom.

City map (seen from very high, north up)
- Green = the ground. On it: the sky's equator (purple) and dotted lines 23.5 north and south.
- Yellow and white dots on it: where the sun and moon are.
- One outer circle (solid yellow) = the sun's path, 0/90/180/270 on it. The big sun rides on it.
- The moon: its own white dotted circle, 5 off the sun's path, with its small circle (epicycle),
  ראש and זנב as pink dots (no words).

Day view (all around the city, N on the left, S in the middle, N on the right)
- Sun comes up on the left, highest in the middle, goes down on the right. Gray = under the ground.
- Equator (purple) and the sun's path (yellow, cut in 12 pieces = the 12 constellations).
- Stars: only bright ones and the ones the lines need. Names for 16 bright stars.
- Constellation lines: only the main lines, picked by hand (northern ones + the 12 zodiac).
  A line that crosses the N edge goes out one side and comes back on the other.
- Winter Hexagon (pink dotted) and Summer Triangle (yellow dotted).
- Moon (small, with the word "Moon") and the 5 planets with names. Names move so they never cover a dot.

Numbers (under the Equator map): Sun place, Moon place, Moon tilt, ראש place, Moon past the sun.
Small Equator map: one outer circle, sun and moon on it, no numbers.

Planets box: two drawings side by side, exactly the same size and scale, to compare them.
No color key (the day view already names the planets).
- "Sun in the middle": planets around the sun at real distances. Sun is small so Mercury shows.
  Circles = average distance, so Saturn and Jupiter sit a little off their circle (the oval). The developer is OK with that.
- "Earth in the middle" (the developer's way): the sun ALSO stays still in the middle, the Earth moves around it.
  Mercury and Venus circle the sun. Mars, Jupiter, Saturn: big circle around the Earth (moves with the Earth),
  plus a small circle the size of the Earth-sun circle. Every planet lands on the same spot as in the left drawing.
  The developer wanted it this way (30-Nov). The name still says "Earth in the middle".

Earth box (two pictures)
- The big Earth going around the sun (not to size): stick (North Pole, always leans to 90), equator,
  Toronto/New York red dot, dots under the sun and moon, the moon's circle.
- The Earth seen from the sun: sun dot in the middle, equator and 23.5 lines, stick.

Planets: the developer's numbers from stars / planets.xlsx (start of 1990), same math as stars / solar-system.html.

Buttons: left arrow = back, right arrow = forward (keyboard too). 1 hour / 1 day / 30 days / 1 year (exactly 365 days). Now.

## Other pages
- 2-Dec-2026: both family pages are OFF (they show "not found"). The code is still here.
  To turn them on again: delete the `rewrites` part in next.config.mjs.
- 2-Dec-2026: Supabase box was asleep, woken up. The family list is now LOCKED:
  the "Everyone can view family members" rule was removed. Only the developer, signed in, can read or change it.
  So if the family pages come back, they show nothing to a visitor who is not signed in.
  To unlock it again (everyone can read): Supabase > the project > SQL Editor, paste this, Run:
  `create policy "Everyone can view family members" on public.family_members for select to public using (true);`
- `pages/family-tree-editable.js` - now on GitHub too. Only reads the family list. Can't change anything.
- `pages/family-tree.js` - the family tree, already online.

## Things to take ideas from
- Stars folder: learning / stars
  - `solar-system.html` - the developer's real-distance planet drawing.
  - `Moon.ipynb` - old moon notebook, with the developer's full moon formula (4 more fixes). Maybe use later.
  - `stardata.csv` (stars), `constellationship.fab` (constellation lines), `planets.xlsx` (planet numbers).
  - `planet_circles.ipynb` - the developer's Earth-in-the-middle drawing idea.

## Other places
- learning folder - where this chat started. Holds the rules and `.claude/launch.json`.
- learning / client-portal / cy-nextjs-live - old empty starter copy. Not linked to GitHub. Maybe delete later.
- CascadeProjects - other Vercel projects (SMS, Yemot). Not part of this.
