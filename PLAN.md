# Plan: Stars and Moon pages

Goal: build pages about stars and the moon on this site, to show a friend.
Next step: the developer will say what to add to the sky page.

## The site
- Folder: dev2 / cy-nextjs-live (this folder). This is the real one.
- Online: cy-nextjs-live.vercel.app
- Code on GitHub: chaimglancz/cy-nextjs-live (branch main)
- Vercel puts it online by itself after every push (about 40 seconds).
- Supabase keys are in `.env.local`. Not on GitHub, and that is right.

## How we work (for a new chat)
- Run the site on this computer: the learning folder has `.claude/launch.json`, name `cy-nextjs-live`
  (runs `npm run dev` here, at localhost:3000). Page: localhost:3000/cy-sun-moon-sky
- Test every change in the browser: wide screen (1280x720, must fit with no scrolling)
  and phone size (375 wide). Check the console has no errors.
- Reload trick: add `?r=<number>` to the address, so the page really loads fresh.
- The small "N" badge at the bottom left only shows on this computer, not online.
- Push only when the developer says yes. Send only the files the developer names
  (so far only `pages/cy-sun-moon-sky.js`). PLAN.md and family-tree-editable.js are NOT sent.
- After a push, check the Vercel deployments page says Ready, then open the live page.

## Last push
- 30-Nov-2026: "Added the sun in the middle drawing." (commit ab3d943). Pushed to GitHub.
  The Vercel build was not checked yet. Check it first.

## The sky page: `pages/cy-sun-moon-sky.js` (ONLINE)
Live: cy-nextjs-live.vercel.app/cy-sun-moon-sky. The real sun and moon, seen from very high, north up.

Real data
- Starts at the real date and hour in Toronto. `cySkyAt` has the formulas (good to about 1).
- Sun moves about 1 a day on the circle, moon about 13, so the moon catches up to the sun.
- Moon also has: its middle place, where it is on its small circle, how far off the flat circle
  (+/- 5), and ראש (head, slides back about 19 a year).
- The developer's own moon formula (stars / Moon.ipynb, solar-system.html) has 4 more fixes.
  Maybe use it later. The sun formula is the same as the developer's.

Three maps (same clock)
- North Pole (small, left, no N/E/S/W), Toronto (big, middle), Equator (small, right).
- Green = the ground. Faded = under the ground. All circles dotted.
- Blue circle (0-360) = the sun and moon path. Turns around the North Pole (star) once a day.
  On it: small yellow (sun) and white (moon) dots.
- The big sun and moon ride on their own bigger copies of the blue circle
  (moon's circle a little outside, sun's circle outside that).
- Moon's small circle (epicycle) on the moon's circle: a dot for the middle place, the small circle
  (real size, from the 6.289 in the formula), and the moon riding on it, with a thin line.
- Tried the moon's circle tilted 5 on the big maps: too messy, taken off.

Box at the bottom right (on a phone: under the maps)
- Lines, one under the other: Sun place, Moon place, Moon tilt (+/- whole degrees), Moon past the sun.
- Under them, a small picture just for the 5 tilt: seen from low on the south side (12 up),
  turns with the Toronto map (every place points the same way as there), W left, E right,
  0/90/180/270 marked, flat blue circle and the moon's white circle 5.145 apart,
  ראש and זנב (pink) where they cross, the sun on the flat one and the moon on its own.

Sun-in-the-middle drawing (left side above the buttons; on a phone right under Toronto)
- Seen from above. Earth at sun place + 180 going around the sun, moon going around the Earth.
- 0 right, 90 top. Not to size (the moon's circle is drawn much bigger).

Buttons and top
- Buttons fixed at the bottom left (on a phone: one bar across the bottom):
  left arrow = forward, right arrow = back, 1 hour / 1 day / 30 days, Now.
- Keyboard arrows work the same way.
- Top shows only the date and time. No title.

Phone order: Toronto, sun-in-the-middle, North Pole + Equator side by side, the box, buttons bar.

Earlier test version used made-up places: sun 270 (winter), full moon 90.

## Other pages
- `pages/cy-sun-moon.js` - first simple drawing. Deleted (in the Recycle Bin), never pushed.
- `pages/family-tree-editable.js` - not pushed. Only reads the family list. Can't change anything.
- `pages/family-tree.js` - the family tree, already online.

## Things to take ideas from
- Stars folder: learning / stars
  - `solar-system.html` - sun and planets going around, with speed buttons. ("Sun to Saturn - Real Distance Scale")
  - `Moon.ipynb` - old moon notebook, with the developer's full moon formula.
  - `stardata.csv`, `stars.xlsx`, `stars2.xlsx` - star lists.
  - `planet_circles.ipynb`, `planets.xlsx` - planets.
  - Many pictures and zmanim notebooks (2022-2024).

## Other places
- learning folder - where this chat started. Holds the rules and `.claude/launch.json`.
- learning / client-portal / cy-nextjs-live - old empty starter copy. Not linked to GitHub.
  Maybe delete later.
- CascadeProjects - other Vercel projects (SMS, Yemot). Not part of this.

## Clean up as we go
- Delete what we don't need, so nothing gets mixed up.
- Already done: the extra GitHub copy (cy-nextjs-live-github) and cy-sun-moon.js are in the Recycle Bin.
