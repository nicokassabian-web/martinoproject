# The Underground Circus

A browser game for up to 16 players, based on Dostoevsky's *Notes from Underground*. Everyone plays on their own screen and joins with a room code. The show runs about five minutes in three phases.

## Run it on your computer

You need [Node.js](https://nodejs.org) 24 or newer (the LTS download is fine). In this folder:

```bash
npm install
npm start
```

Then open:

- **Host screen** (project this one): <http://localhost:3000/host>
- **Player screen:** <http://localhost:3000/>

`npm test` runs the automated checks.

### Test alone with bots

Open <http://localhost:3000/host?bots=15>. The room fills with 15 fake players and leaves one place for you. The host screen only shows the game, so **to play, open the player screen in a second window** and join with the room code. If the room is full, a real player who joins takes a bot's place.

To jump ahead, press **Start the show** and then **Skip**: once for the dinner, twice for the fight.

To rush through the timers, start with `TIME_SCALE=0.1 npm start` and every phase runs ten times faster.

## How Phase 1 works

Nobody plays Phase 1; everyone watches it together. Only the host has a **Skip** button. Every frame is worked out from the shared clock, so all screens match and a late joiner lands in the right moment.

Scene and quote times are in [`public/js/cinema/timetable.js`](public/js/cinema/timetable.js), in seconds. If you swap in a longer quote, run `npm test`: it tells you when a quote isn't on screen long enough to read.

## How Phase 2 works

- Six rounds of 18 seconds. A guest says something, and each player picks an answer by clicking, tapping, or pressing 1 to 4. They have about 13 seconds.
- One answer is normal. The others are the Underground Man's impulses, and five of them are his real words. In round 5 every answer is an impulse.
- Composure starts at 30. The normal answer adds 16, an impulse or silence takes away 6, and round 5 takes 10 from everyone. A perfect dinner ends at 100.
- After each answer, the player sees the real quote for that round and its citation, with nothing else added.
- The host screen shows the class average and how many people have answered. When a round closes, it shows the count for each answer and the class's favorite wrong one.

The guests' lines and the made-up answers are in [`public/data/dinner.json`](public/data/dinner.json), and you can rewrite them freely. Restart the server after editing that file. Keep real quotes out of it: an option with `"quote": "slot7"` takes its text from `quotes.json`.

## How Phase 3 works

- **Click Society** to run up and hit it, and **click the floor** to run there. Hold the button down to keep swinging or keep running. A click made while you're knocked over waits until you're back up.
- WASD or the arrow keys and Space work too. Phones can tap the same way, and also get a thumb stick and a Swing button.
- Your own clown, swings and hits show at once on your screen. The server still decides what counts.
- Society has one health bar shared by the whole class, and it grows with the number of players.
- Each attack shows its danger zone in red before it lands: a **shockwave** around Society, thrown **rules** (Crystal Palace bricks and 2×2=4), and a spinning **applause sign**.
- A hit knocks a player down for 2 seconds. Nobody is ever out.
- Composure from the dinner adds up to 25% damage.
- The finale starts the moment Society falls or time runs out. It isn't part of the five minutes, so allow another 30 to 50 seconds (depending on the length of the last quote) before the credits, which stay up until the host goes back to the lobby.

## Sound

All sounds and music are made in code, including an original waltz. The projector plays sound and players start muted, so the room doesn't hear sixteen copies at once. Anyone can change their own screen with the **Sound** button or the M key, and the choice is remembered.

Browsers keep a page silent until someone clicks on it. Pressing **Start the show** is enough. If you refresh the host page partway through, click anywhere to bring the sound back.

## Put it online with Render

1. Push this folder to its GitHub repository, `martinoproject`. After the first deploy, Render redeploys every time you push.
2. At [render.com](https://render.com), choose **New > Web Service** and connect that repository.
3. Use these settings:

   | Setting | Value |
   | --- | --- |
   | Language | Node |
   | Build command | `npm install` |
   | Start command | `npm start` |
   | Instance type | Free |

   Or choose **New > Blueprint** instead, and Render reads the same settings from [`render.yaml`](render.yaml). The Node version comes from `.node-version`.

4. When it finishes, Render gives you an address ending in `.onrender.com`. The host screen is that address plus `/host`.

### On the day

- **Open the host screen a few minutes early.** A free service goes to sleep after 15 minutes without visitors, and takes about a minute to wake up. It stays awake while the host screen is open.
- **Don't push changes to GitHub during class.** A redeploy restarts the server, which closes every open room.
- **Try it once on the school network beforehand,** in case a filter blocks `onrender.com`.
- **Connect the projector laptop's sound,** and check the volume in the lobby, where the waltz is already playing once you've clicked the page.
- Anyone on a phone should turn it sideways. Held upright, the game still works and shows quotes in large type under the picture.
- If someone's connection drops or they refresh, they return to their own place. The host can refresh too.
- To remove a player from the lobby, hover over their name on the host screen and click ×.

## Fill in the quotes

Every quote is in [`public/data/quotes.json`](public/data/quotes.json). No code changes are needed. For each entry, replace `TODO` with the text and citation from your copy:

```json
{
  "id": "slot1",
  "text": "TODO",
  "part": "I",
  "chapter": 1,
  "page": "TODO",
  "useIn": "Phase 1, scene 1",
  "note": "What this slot is for. Never shown in the game."
}
```

- Change `part` and `chapter` if you swap in a different quote.
- A `note` containing `CHECK PAGE` marks a page number that still needs checking against the book.
- If the quote contains straight quotation marks, put a backslash before each one: `\"like this\"`. Curly quotes (“ ”) need nothing.
- Keep the commas and brackets as they are.
- `publisher` and `year` for the Works Cited entry are under `worksCited` at the top. Check them against your copy's title and copyright pages.
- `madeBy`, under `credits`, is the line below the title on both home pages. Set it to `TODO` to show nothing.
- Refresh the page to see your changes.

The host lobby shows what is still missing, and warns you if the file has a typo. An unfilled quote appears in the game as `[MISSING QUOTE]`.

## Change the timing

The length of each phase, in seconds, is at the top of [`server.js`](server.js):

```js
const PHASE_SECONDS = {
  cinematic: 120,
  dinner: 120,
  battle: 60,
};
```

Just below it, `SOCIETY_HP_PER_PLAYER` sets how tough Society is. At 500, a room of bots wins with about ten seconds left. Raise it if the class wins too early, and lower it if they never get close.

## Where things are

| Path | What it does |
| --- | --- |
| `server.js` | Timing settings; starts the web server |
| `lib/lobby.js` | Room codes, joining, reconnecting |
| `lib/room.js` | One room: its players and the master phase timer |
| `lib/dinner.js` | The Phase 2 dinner: rounds, answers, Composure |
| `lib/arena.js` | The Phase 3 fight: positions, hits, attacks |
| `lib/bots.js` | How the fake players behave |
| `public/js/net.js` | Connection to the server and the shared clock |
| `public/js/shared/` | Dinner and fight rules used by both the server and the browser |
| `public/js/art.js`, `art-cinema.js`, `art-dinner.js`, `art-battle.js` | All the artwork, drawn in code |
| `public/js/cinema/` | The opening cinematic: its timetable and each view |
| `public/js/sound/` | Sound effects, the waltz, and the sound button |
| `public/js/scenes/` | One file per phase, plus the lobby and finale |
| `test/` | Automated checks |

Phaser 3.90 is included in `public/vendor`, so the game doesn't depend on an outside site that a school filter might block.
