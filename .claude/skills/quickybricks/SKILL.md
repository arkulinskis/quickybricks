---
name: quickybricks
description: Context, workflow and recipes for QuickyBricks (folder QuickyBricks-forms), the user's Anvil app built as native Anvil Forms (Python + HTML templates, a layout, custom components, RepeatingPanels) around a three.js engine. A silly kids' 3D cube game: roll cubes, doodle faces, hold hands in a shared World to breed cube babies. Load this before any feature request, bug fix, restyle, content change or deploy for this app.
---

# QuickyBricks: working on the app

**What it is:** a browser game for kids (with a grown-up; accounts 16+). Each character is a rounded 3D cube with a
colour, 1 of 10 eyes, 1 of 10 mouths, a face doodle and a name; rolling it lands a side on top and one of six silly
events happens. Players make 10 cubes by hand, then get more by holding hands with other players' cubes in the World
(both get a baby). Areas: landing playground (no account), Cubby, Maker, cube card, World (+ 3-letter chat), Shop,
Champs, admin moderation. README.md has every rule and number.

**Where it lives:**
- Folder `C:\Users\arkvi\Documents\CLAUDE\QuickyBricks-forms\` = the git clone of
  **github.com/arkulinskis/quickybricks**, branch `master`. "git" layout: the folder *is* the Anvil app. Anvil pulls
  master; pushing is the deploy. Live: https://quickybricks.com.
- Native Forms since 2026-11-08 (forms branch merged that day). The old source folder `..\QuickyBricks` is retired
  (RETIRED.md; its deploy.py refuses to run): never deploy from it.
- Made like `APP_MAKER\template-forms`; its guide has the general Forms patterns, accessibility and design-kit rules.
- **README.md** lists every feature. **APP_MAP.md** is the code map: read it first, regenerate after changes
  (`python -I C:/Users/arkvi/Documents/CLAUDE/APP_MAKER/standard/app_map.py quickybricks`).

**What the user wants:** "Bubblegum Toybox": very silly, for kids. Vanilla #fff4e0 page with sprinkles, grape ink
#3b2a5a, bubblegum #f0428c, mint #19bfae, lemon #ffd23f; dark bg #241a3a. Lilita One (headings, buttons) + Baloo 2
(body). Thick 3px grape outlines, hard offset "sticker" shadows, wobbly hovers, confetti, emoji. They insisted on:
three.js at the core, everything in the browser, landing page playable before sign-up, 10 hand-made cubes max, babies
take one parent's eyes and one parent's mouth + a merged colour, chat ephemeral and 3 letters with 30 s between
messages enforced on page AND server. Claude assumes details and builds; Claude deploys. Every page fits 390 px.

## Workflow for any change

1. `git pull --ff-only` (Anvil commits "Edited ..." when the user changes something in the IDE).
2. Edit a page's template and Python side by side (`client_code/Pages/X/`), or the engine (`theme/assets/qb.js`,
   `qb-play.js`).
3. `python tools/check.py` (no -I) -> **ALL CHECKS PASSED**: `anvil validate`, JS syntax, asset hashes
   (`tools/assets.py`), server tests.
4. `python -I tools/ui_test.py` (Docker Desktop running) -> the smoke test (tools/ui/smoke.js: every page as guest /
   member / admin at desktop + phone width; rolls the playground cube, rolls on the server, sends a cube to the World).
   Server edits need `--restart`; `--stop` at the end.
5. Commit as arkulinskis with the Co-Authored-By line; `git push origin master`. New tables/columns: tell the user to
   accept the **Schema Mismatch** alert ("The schema of the source code is correct"). Regenerate APP_MAP.md.

## Architecture

```
client_code/
  startup.py, router.py, state.py, auth.py, legal.py   as template-forms (legal.py = the kit: don't edit);
                 router.show() calls leave() on the old page
  qb.py          Python <-> engine: window.QB_BRIDGE (whitelist roll_cube, get_faces), qb.store_get (browser storage)
  Layouts/Shell  header, account menu, footer (4 links), phone tab bar
  Pages/         Landing (the game), Story, Bricks, Words, Album, Grownups, NoNet, Auth, Cubby, Make, Cube, World, Shop,
                 Champs, Profile, Admin
  Components/    Stage (mounts a 3D controller), DrawPad, Thumb, Cubedex, LoveBar, Rainbow
  Dialogs/       Baby, CubeCard, GrownupGate, TuckIn, Report, SendOut, Surprise        Items/  lists
server_code/     rules.py (every number, the six roll events, shop items, world map, names, colours, chat),
                 Cubes.py, World.py, Shop.py, Champs.py, Quests.py, Safety.py, DemoData.py, Accounts, Admin,
                 Feedback, common.py, SchemaCheck, legal_server, seo_routes
theme/assets/    qb.js (game data, faces/thumbnails, sounds, d-pad, draw pad, three.js
                 Stage/Actor, the roller), qb-play.js (glue: UI.api/UI.toast via QB_BRIDGE; controllers QBP.hero,
                 QBP.cubby, QBP.world; QBP.thumb/face/cubedex/poster/chatClean), three.min.js (r158 UMD),
                 qb-scene.js (QB.builder merges models into one mesh; Stage.sky/nature/scenery), qb-more.js (QB.act + the
                 acts table, QBP.demo/story/words/bricks, local voices, album poster, offline copy),
                 ark-music.js (shared player, generated), app.css, app-kit.js, theme.css
```

## How things are done here

- Pages, lists, dialogs, buttons, server calls: the template-forms patterns (its guide).
- **Components/Stage** mounts a controller: `self.stage.mount(kind, data, hooks, pad=dom_node)`; it starts on the
  component's `show` and is destroyed on `hide` (it holds a WebGL context; browsers allow ~16). Hooks are Python
  functions the engine calls with JSON text (`onResult`, `onSelect`, `onPickOther`, `onChat`, `onNews`); the page
  calls back through `self.stage.ctl` (`setData`, `select`, `sync`, `celebrate`, `findEgg` ...). Check
  `self.stage.live()` first.
- **World:** Pages/World polls `get_world` every 3 s and hands each reply to `ctl.sync(json)`; `leave()` stops the poll
  and the chat clock. "Can they hold hands?" text = `why_not()` there (same order as `World.hand_problem` on the
  server, which decides for real).
- **Browser storage keys** are the JS version's (`quickybricks.draft` = the landing cube the Cubby adopts after
  sign-up, `sel`, `wsel`, `pos.<user id>`, `mute`, `theme`). Read them with `qb.store_get`.
- `QB.keys` ignores arrow keys while an Anvil dialog is open (`body.modal-open`).

## Play together, Paper Cube, Tuck-in Time (2026-11-20)

- **Play together:** `client_code/moves.py` holds the Silly Moves (`MOVES`, `SPECIAL`, `SHEET`), the settings and the
  turn (browser storage keys `together`, `readaloud`, `names`, `turn`; no server). `Components/MoveCard` sits over the top
  of a stage inside a `.qb-stagebox` (never over the d-pad); pages call `self.move_card.show_for(res)` from their roll
  hook (Landing, Cubby, Cube; not the World). Each move = (words, picture, acts): the cube shows it (`QBP.demo`).
  `Components/TogetherBar` = the toggles + names, in the grown-up corner.
  Read to me = `QBP.say/sayIf/hush` in qb-play.js (speechSynthesis, ONLY voices with `localService`: online voices send the text away; without one the
  button is hidden);
  `state.toast` speaks through `QBP.sayIf`, `router.show` calls `QBP.hush`, `Items/Quest` has a 🔊.
- **Paper Cube:** `QBP.papercraft(cube, moves.sheet())` (via `qb.paper_cube`), 1654x2339 PNG, content inside the top
  2150 px so Letter prints it whole. Net = START_ORIENT (heart top, face, cupcake, swirl upside down; cloud left, spring
  right). Side pictures come from `QB.paintIcon` (the 3D textures call the same function).
- **Tuck-in Time:** `client_code/bedtime.py` (timer in storage key `timer`, 15 s clock started by Shell's show, the
  little sun and the sleep screen live in `Layouts/Shell`), set in Pages/Grownups. No warning, no countdown: `QB.drowsy`
  0..1 rises in the last 3 minutes and every stage, the light and the music follow; a page with `playing()` True (a story)
  may finish first. `Dialogs/TuckIn` + `Items/TuckCube`,
  `Components/GrownupHold` (3 s press-and-hold: the user wanted a simple grown-up check, no stored PIN). While asleep
  `QB.paused` stops 3D drawing and music, QB.keys ignores keys and the World stops polling. Server: `Cubes.tuck_in(day)`
  / `claim_dream(day)`, `dream_day` + `dream_at` inside `users.inventory` (no column); ready when the browser's day is
  later AND 6 h passed (`DREAM_WAIT`); the browser's day is trusted only within a day of the server's.
- **Gentle streak:** `gift_info` no longer resets a missed day.

## For small children: rules that every change keeps (2026-12-26)

- Everything a child taps is at least 60 px, one tap, no precise drag; a joke or reward must be visible without sound.
- `gate.py`: every `<a>` out of the app, `#auth`, `#profile`, `#admin`, `#grownups`, the avatar and feedback ask for a
  3-second hold (open for 10 minutes, in memory). New page for grown-ups? Add it to `LOCKED`. The link to Little Hero is in
  Pages/Grownups and nowhere else.
- `shelf.py`: `mine()` = the child's cubes whoever is signed in (a member's copy under `cubes`, a guest's `draft` + `shelf`).
  A draft with `fresh` was never played with: the Cubby of somebody who has cubes doesn't adopt it.
- **Offline:** `QBP.offline.save()` puts the page, engine, fonts and runtime into Anvil's service-worker cache ("v0") once per
  version; `startup.py` starts without a server when the first call fails. Pages that need the server are in
  `router.NEEDS_NET` (they show Pages/NoNet). A new file the game needs offline: the list in `offline.save` (qb-more.js).
  Test with a service worker and no network: BusyBun-forms/tools/live/drive.mjs, `KEEP_SW=1`, the same profile twice.
- **No outside address on load:** no CDN, font service or widget in anvil.yaml; the promise in Landing and Grownups depends
  on it. Prepsto's script loads in `state.feedback()`, YouTube after a click.
- **Stories:** `stories.py`: 6 places x 6 events, each written by hand in four parts with stage directions. **Builds:**
  `bricks.py`. **Words:** `words.py`, masculine forms (le cube, klucis). `tools/testing/test_client_data.py` checks all three
  (lengths, known acts, gravity and balance of every build).

## Recipes

- **New story act:** `ACTS` in qb-more.js. **New place:** `Stage.prototype.scenery` in qb-scene.js + the stories for it.

- **New Silly Move:** add it to `MOVES` in client_code/moves.py (indoor-safe, starts lower-case).
- **New page / server function / table:** template-forms recipes; add the address to tools/ui/smoke.js.
- **Change a game number** (limits, rewards, chat timing): `server_code/rules.py`; if the page shows it, also `QB.*` in
  qb.js (QB.guestReward, QB.GROW_ROLLS) and the copy in Landing/Shop/README.
- **New hat:** `HATS` in rules.py (key, name, price), `QB.HATS` (name, emoji) and a branch in `buildHat()` in qb.js (the
  hat sits on the cube top at y=0). **Seasonal hat:** `SEASONAL_HATS` (months) too; decorations in
  `Stage.prototype.decorate` and `QB.season()` dates.
- **New Cubby toy:** `TOYS` in rules.py, `QB.TOYS`, and a branch in `Stage.prototype.prop` (max 6, `cubbyGround` spots).
- **New World prop:** `PROPS` in rules.py (blocks its tiles on server and page) + draw it in `Stage.prototype.prop`.
- **New eyes/mouth:** `eyes()` / `mouth()` in qb.js (canvas 256, eyes at y≈108, mouth at y≈168), the names in
  QB.EYES/QB.MOUTHS, and raise the 0..9 checks in Cubes.create_cube (and the Cubedex grid).
- **Change an event's effect:** `Actor.prototype.play` in qb.js (animate `squash`, never `mesh.quaternion`); its face
  expression is `EXPR`. **Idle animations:** `Actor.prototype.idle`.
- **Sticker:** `STICKERS` + the `got` dict in Champs.py. **New quest:** `QUESTS` in rules.py + `Q.bump(user, "<key>")`
  where it happens (event quests use the event name, no code).
- **Demo content:** DemoData.py (`is_demo=True`, `DEMO_TABLES`, children first).

## Gotchas

- `QB.roll` (qb.js) and `rules.roll` (server) must stay identical: the roller predicts, the server confirms (and
  reverts on "Bonk!"). Face id 4 (+z) is the face with eyes; BoxGeometry group order = face ids.
- **three.min.js** is the r158 UMD build. Its first line starts with `0,` (was a `console.warn(...),`): don't strip it
  or the file becomes a syntax error.
- Headless Chrome draws WebGL with SwiftShader (drive.mjs flags), so screenshots show 3D.
- Hero stages (landing, Maker, cube card) are a 5x5 grid inside the round mat: put the cube at x 2, z 2 and give the
  roller `move: true`, or it only tips over in place.
- Rolling never lands the same side on top twice in a row, so "combo" ideas use other patterns (the Rainbow Roll uses
  the last six tops).
- Demo users are `enabled=False`: count them in leaderboards with `o["is_demo"]`; demo owners never get twin babies.
  Removing demo data unlinks real babies from demo parents first.
- Server type annotations exist only for `anvil validate` (Accounts `changes: dict`, rules `PROPS: list`).
- Email confirmation is off: whoever first signs up with an ADMIN_EMAILS address (Accounts.py) becomes admin.
- Never write Anvil's theme-colour token pattern (percent, `color:`, name, percent) in theme.css.

## Music

`QB.music` in qb.js counts live 3D stages (add in the Stage constructor, remove in destroy with a short delay) and
follows `QB.muted()`. Player = `window.ArkMusic` in theme/assets/ark-music.js, written by
`APP_MAKER/tools/music_sync.py`: edit `APP_MAKER/media/public/ark-music.js` and re-sync, never the copy.

## Privacy & Terms (legal kit)

From `C:/Users/arkvi/Documents/CLAUDE/APP_MAKER/legal-kit` (`apps/quickybricks.json`): `python -I build.py
quickybricks && python -I install.py quickybricks` there (writes theme/assets/legal-kit.js, client_code/legal.py,
server_code/legal_server.py, the head_html tag), then `python tools/assets.py` and deploy. Sign-up keeps the tick box
(Pages/Auth). Continue with Google: `login_with_google()` returns None for someone without an account, so auth.py then
calls `signup_with_google()` (needs the tick first). Consent is stored in `users.legal_version`, `legal_accepted_at`,
`legal_source`. Feedback = Prepsto only ("Submit feedback").
