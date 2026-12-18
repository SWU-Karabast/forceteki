# Twin Suns and Always Two: multiplayer test research

Research for server-side multiplayer support: Twin Suns (3-4 player FFA) and Always Two / Doubles (2v2). Docs and data only; no engine or card code.

- `card-test-needs/` is the main output: per set, the Twin Suns and Always Two tests each card still needs (generated from `card-notes.json`). Each card is listed under its first printing, where it is implemented, with its internal name. Cards with no text, keyword-only cards and the generic bases were not reviewed on purpose; see `card-test-needs/README.md`.
- `engine-test-notes.md` lists the behaviours that are tested once at the engine level, so the per-card lists do not repeat them.
- `rulings.md` holds the judge rulings and deductions the notes rest on; anything the official rules already say is left out.
- `open-questions.md` lists what is still unknown.

## Tags

Each test line in `card-notes.json` is `{ "text": ..., "tags": [...] }`. The tags say which area of the work a line depends on, so each project can pull its own tests; in `card-test-needs/` they follow the line, as `` `[derived, elimination]` ``. A line may have several tags, and cites a ruling (R1, R2, ...) in its text only where that is relevant or unusual. The list is `TAGS` in `card-text.js`:

| Tag | Area | What a line is about |
|---|---|---|
| `choice` | CHOICE | Choosing an opponent or a player; effects aimed at one player or at each opponent |
| `scope` | VOCAB | "Each opponent", "enemy" and "opponents" covering all of them; selecting cards across every opponent |
| `seats` | MODEL | Seat order and neighbours: "the player to their right/left", "in player order" |
| `visibility` | VISIBILITY | Hidden information: look at, reveal, hands and decks |
| `trigger` | TRIGGER | Trigger order across players; abilities an opponent can trigger |
| `derived` | DERIVED | Players taken from events: who collects a Bounty, the defending player, giving control to another player |
| `elimination` | held: elimination, end of game | A player eliminated mid-effect, removing their cards, winning or losing through a card |
| `game-flow` | held: game flow | Setup, mulligans, regroup, initiative-first prompts |
| `twin-suns-format` | held: Twin Suns format | Blast, Plan and the other counters; two leaders |
| `teammate` | Always Two | Teammates are friendly but not "you": their units, base and resources, shared Sentinel; bases at 0 HP that do not eliminate |
| `shared-initiative` | Always Two | The team's shared initiative ("you have/take the initiative") |
| `general` | | Fits none of the other areas |

The area names in capitals are the workstreams of the multiple-opponents plan (`../multiple-opponents/`); "held" are the projects it holds for later.

Tooling (both need the card data in test/json: any build writes it, or `npm run generate-cards`):
- `node card-notes-viewer.js` opens a small local viewer (http://localhost:8123/; `LAN=1` to use it from a phone, on a trusted network only: there is no sign-in, so anyone on the network can edit the notes) to browse the cards and their tests, and to edit them. It saves to `card-notes.json`.
  - Nothing is shown until you pick a filter: type (Base, Leader, Unit, Event, Upgrade), Space or Ground for units, cost for units, upgrades and events, one or more aspects (a card must have all selected), a set, or a search.
  - The top drop-down chooses cards with tests, without tests needed, reviewed or all; with "With tests", a Tests row narrows it to Twin Suns, Always Two, either or both. Cost buttons with no matching cards are grayed out.
  - A toggle in the top right switches between a grid of card images (a badge on each shows its test count for the chosen format) and a plain list of title, subtitle and test counts. Click a card or row to expand it, and click the image or Close to fold it back.
  - With "With tests", a Tag row narrows it to cards with a test line carrying that tag. Each line's tags show as chips under it.
  - Cards are read-only until you press Edit; Save writes the change to `card-notes.json`. In the editor a line's tags are written as a prefix, `[derived, elimination] text`; an unknown tag is refused.
- `node build-static-viewer.js` builds `card-notes-viewer-static.html`, a read-only copy of the same viewer with the cards and notes embedded, so it opens straight from the file (double-click it; no server, and the card images and aspect icons load from the web). It has no Edit button and shows a "Read-only snapshot, built <date>" note. It is gitignored, since it embeds the full card text: build it when you need it, and share the file directly.
- `node build-test-lists.js` regenerates `card-test-needs/` from `card-notes.json`. `card-text.js` is shared by the viewer, the static build and the list builder; it applies official errata to the card text.

To do:
- Look into a CI job that builds the static viewer and publishes it to GitHub Pages, so there is a hosted, always-current read-only link without committing the built file (suggested in the review of #3222).
