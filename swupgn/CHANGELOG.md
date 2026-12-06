# Changelog

## 0.1.0

First release of the redesigned SWU-PGN format (`SWU-PGN/0.1`): an entity model with board
diffs, three profiles (`full`, per-seat perspective, `public`) produced by one redaction
algorithm, narrative blocks with per-kind contracts, registries, a JSON schema, and a conformance
suite.

The SDK has three entry points: `@swupgn/format` (parse, serialize, apply, boardAt, render,
registries), `@swupgn/format/writer` (serialize, diff, redact) and `@swupgn/format/validate`.

Files of the earlier 1.0 pilot format are legacy. They are not readable as 0.1 and there is no
migration path. The format freezes at 2.0, not 1.0.

### Changes since the 2026-11-03 draft

From the SWU Forge review (2026-11-04):

- A face-down departure from a hand the viewer cannot see makes the viewer lose track of every
  card it knew in that hand (§10.3, R-17, W-63).
- Each block kind has a field contract (§22.4). A writer that writes blocks writes one for every
  occurrence (W-64, W-65), and the validator checks the contracts (V-16).
- Ids are never shared across files. A host MAY give players the `full` file after the match
  when every seat agrees (H-05).

From the maintainer review (2026-11-18):

- Only the board at each step is normative. A writer MAY leave out an entity, a reveal or an
  effect that begins and ends within one step group, unless a block it writes names it (§8.2, W-37).
- Effect entities are a SHOULD (W-31), with a granularity rule: one entity per effect that one
  ability resolution creates. Effect audiences that widen later are an open issue (§23).
- Setup has steps: step 0 is the first decision of the game, and `g.phase` is `setup` until the
  action phase (W-39). A prompt that asks both seats at once is one step, its blocks giving
  the seat with the initiative first (§8.2).
- A block records only an event both seats observe, and its `amount` holds only what its
  contract defines (W-54).
- Vectors pin the board at every step (`N.<profile>.boards.jsonl`, §19). §19 describes the drift
  and privacy checks every writer should run in its own CI.
- Registry: `keywords` and `traits` give their exact format; `exhausted` no longer applies to
  upgrades (CR 1.5.4.b); ability ids are opaque and unstable.
- Wording: a deck pass inside one step (W-22 note), the reveal exception to "cannot link" (§10.3),
  and decision steps that collapse long resolutions (§8.2).

From the SWU Forge feedback (2026-11-19):

- Four block kinds: `control`, `return`, `exhaust` and `ready` (§22.4), so a consumer can count changes of
  control, returns to hand, and cards exhausted or readied by an ability. Costs that another block
  already records (an attack, a card's own ability, resources paid) and the regroup phase are not
  occurrences (§13.2).
- A block that names a card returned to a hand is written before the move, so the reference survives
  redaction (W-66).
- A played event that moves to `discard` is not a discard: `discard` blocks are only for cards discarded
  from a hand or a deck (§13.1, §22.4).
- A deck's name, a deck id and a room id stay out of the file. A host that delivers a file to an
  account a player linked sends that player's own seat, deck name and deck id beside it, and nothing
  about the other seat (§16.3, H-06). A site that holds both seats' files of a game treats the pair
  as a `full` file.

From the audit against Comprehensive Rules v9.0 and every card (2026-12-02):

- Privacy: an effect's `text` and `untilText` name nothing but its source and targets, and `Reason`
  names no card and no person (W-70). A seat is always in the audience of its own cards in its hand
  and resource row (W-71).
- Blocks: three new fields. `by` is the seat that chose when it is not `p`. `how` is the way it
  happened, from a short list per kind (combat, excess or indirect damage; a smuggle, plot or
  piloting play; a random discard or return; why a unit was defeated; how the game ended).
  `ability` is the writer's id for the ability. An `ability` or `trigger` block's `text` is the
  ability's name and stays in every profile while the block keeps its references (R-09).
- Blocks: `plan` and `blast` kinds for the counters of two-seat Twin Suns games. `amount` on
  `ability`, `via` on `damage`, `group` on `trigger`. A discard from an empty hand has no targets.
  The contracts now say how to write prevented damage, a declined optional trigger, a delayed effect
  that resolves, a cost paid with other cards, a replaced attacker and the order of regroup.
- Attributes: `g.lastPass`, `g.attacker`, `g.defender`, `g.plan`, `g.blast`. `power` and `hp` on an
  upgrade are what it gives its host. `keywords`, `traits` and `blank` apply to any card.
  `abilityUses` applies to effects, with one entry per option of a modal ability. `power` and `hp`
  are never below 0. `g.round` is 1 from the start.
- Effects: `text` is required (W-31). A constant ability is not an effect entity.
- Two more block kinds, with a block in every vector that has an occurrence: `token` (tokens are
  created) and `deck` (cards put on the top or the bottom of a deck, in order, written before their
  `remove`). The player who looked keeps what they put back, in order, in the block of their own file.
- An effect's audience follows its source: a `reveal` with no `card` widens it (W-31, A-09). An
  effect whose source is revealed later is no longer hidden for good.
- The zone registry says which zones are in play. Credit tokens and the Force token are seat
  attributes, not entities. §7.4 lists what is deliberately not on the board.
- `keywords` outside play: piloting or exploit on a card in a hand; smuggle, plot or exploit on a
  resource. The row said plot for a hand; Plot is used from the resource row (CR 7.5.19).
- An ability of a card that left the board at an earlier step (a defeated token's When Defeated,
  a unit put back into its deck) is written without the reference to that card, and its `parent`
  leads to the block that last named it (W-72). So `src` is optional on `trigger`, `heal`,
  `exhaust`, `ready`, `search` and `name`.
- A `deck` block's `targets` is optional. Cards that a look showed at an earlier step are no longer
  entities when they are put back, so the block counts them in `amount` and names only the ones
  that still are.

For a complete record (2026-12-02), from the port of the forceteki-client replay viewer:

- The goal is stated in §1: a file should hold everything a tool needs to recreate a game and
  understand it, without knowing the rules.
- `pos`: the place of each card and token among the entities of its zone, seat and parent, 0 to
  n−1 (§7.3, W-68). A writer that writes it writes it everywhere. A redactor gives a viewer a place
  only where the viewer can see into the zone: never for a card in a hand that is not its own
  (§10.3, R-18). The validator checks the places at every step (`bad-pos`, V-17).
- `deckOrder`: a seat's deck, top first, current at every step. It is the first attribute of the
  new class `full`, which only a `full` file holds (§7.3, W-69). What a deck holds, without its
  order, follows from the seat's complete `DECKS` line and the board, and §7.3 says how.
- Effect entities are required, no longer recommended (W-31): a board with no effect entity has no
  lasting or delayed effect in force.
- A new vector, `zone-order`, holds a game with every place recorded and both decks' order, in all
  four profiles, and a new negative file covers `bad-pos`.
- The agreement H-05 asks for may be standing: two players in a group that shares its members' games
  (a team) have agreed for the games they play against each other, with no question per game (§16.3).
- A `choice` block's `text` is the option chosen, in the words both seats were shown, and a redactor
  keeps it unless it dropped one of the block's references (R-09, W-54, §22.4). Before, only a
  `full` file said what a mode choice chose.
- Open issues (§23) now list what is still missing: what a choice offered, the cards a seat
  knows in a deck, and a seat's own deck order in its own file.
