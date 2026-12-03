# Twin Suns and Always Two: multiplayer test research

Research for server-side multiplayer support: Twin Suns (3-4 player FFA) and Always Two / Doubles (2v2). Docs and data only; no engine or card code.

- `card-test-needs/` is the main output: per set, the Twin Suns and Always Two tests each card still needs (generated from `card-notes.json`). Each card is listed under its first printing, where it is implemented, with its internal name. Cards with no text, keyword-only cards and the generic bases were not reviewed on purpose; see `card-test-needs/README.md`.
- `engine-test-notes.md` lists the behaviours that are tested once at the engine level, so the per-card lists do not repeat them.
- `rulings.md` holds the judge rulings and deductions the notes rest on; anything the official rules already say is left out.
- `open-questions.md` lists what is still unknown.

Tooling (both need the card data from `npm run get-cards`):
- `node card-notes-viewer.js` opens a small local viewer (http://localhost:8123/; `LAN=1` to use it from a phone, on a trusted network only: there is no sign-in, so anyone on the network can edit the notes) to browse the cards and their tests, and to edit them. It saves to `card-notes.json`.
  - Nothing is shown until you pick a filter: type (Base, Leader, Unit, Event, Upgrade), Space or Ground for units, cost for units, upgrades and events, one or more aspects (a card must have all selected), a set, or a search.
  - The top drop-down chooses cards with tests, without tests needed, reviewed or all; with "With tests", a Tests row narrows it to Twin Suns, Always Two, either or both. Cost buttons with no matching cards are grayed out.
  - A toggle in the top right switches between a grid of card images (a badge on each shows its test count for the chosen format) and a plain list of title, subtitle and test counts. Click a card or row to expand it, and click the image or Close to fold it back.
  - Cards are read-only until you press Edit; Save writes the change to `card-notes.json`.
- `node build-static-viewer.js` builds `card-notes-viewer-static.html`, a read-only copy of the same viewer with the cards and notes embedded, so it opens straight from the file (double-click it; no server, and the card images and aspect icons load from the web). It has no Edit button and shows a "Read-only snapshot, built <date>" note. It is gitignored, since it embeds the full card text: build it when you need it, and share the file directly.
- `node build-test-lists.js` regenerates `card-test-needs/` from `card-notes.json`. `card-text.js` is shared by the viewer, the static build and the list builder; it applies official errata to the card text.

To do:
- Look into a CI job that builds the static viewer and publishes it to GitHub Pages, so there is a hosted, always-current read-only link without committing the built file (suggested in the review of #3222).
