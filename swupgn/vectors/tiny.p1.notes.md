# `tiny.p1.swupgn`

This file is `tiny.full.swupgn` redacted by SPEC §11 for seat 1 (`perspective:1`). These notes are hand-reviewed and informative; the vector files are the normative part.

## Scenario

The worked example of the specification: SPEC Appendix A reproduces the `RECORDS` of `tiny.full` and `tiny.p1`, and `test/fixtures/design-7-1.ndjson` holds the same records as `tiny.full`. A card is searched out of a deck, put back on top of it and drawn again. Every card does what its real text says. This version replaces the stand-ins of the first draft, which played two units as events. The `p1`, `p2` and `public` files and all four boards were derived by hand. A spec-reading cross-check then gave the same bytes.

| Step | What happens |
|---|---|
| 0 | Setup (`g.phase` `setup`). P1 holds Battlefield Marine (`SOR#095`), New Tactics (`HMW#218`) and Rebel Assault (`SOR#103`); P2 holds Bodhi Rook (`SOR#201`) and Trust Yourself (`HMW#101`). Each seat has a base and a leader. Each deck is shuffled (a `shuffle` block per seat) and each seat draws its opening hand (a `draw` block per seat, sharing a `group`). |
| 1 | The mulligan decision, made by both seats in one step (W-39): both keep, a `mulligan` block each with `amount` 0. |
| 2 | Each seat puts one card into its resource row, chosen by both seats in one step, P1 (which has the initiative) first. A `resource` block each, sharing a `group` (W-65). The action phase begins: `g.phase` becomes `action` and `g.active` 1. |
| 3 | P1 plays Battlefield Marine to ground and exhausts its resource. |
| 4 | P2 plays Bodhi Rook (3/3). His When Played looks at P1's hand: each card in it is revealed to [2] (W-43). P2 discards the non-unit Rebel Assault from it, which is revealed to everyone before it moves (W-44). New Tactics stays in P1's hand, known to P2. |
| 5 | P1 passes. |
| 6 | P2 plays Trust Yourself. A Shield token goes on Bodhi Rook, created after Bodhi is in play (W-28). P2 then searches the top 3 of P2's deck (`SOR#200`, `SOR#202`, `SOR#212`), draws Strafing Gunship (`SOR#212`), and the other two go to the bottom unseen. |
| 7 | P1 plays New Tactics on Bodhi Rook. P2, his owner, chooses the top of the deck (a `choice` block). The Shield token is defeated as he leaves play, then Bodhi goes on top of P2's deck. |
| 8, 9 | Both seats pass. Regroup: each draws 2. P2 draws Bodhi Rook again, as a new entity (W-22). |
| 10 | P1 resources one of the cards it drew. |

## The redaction in brief

- The opponent's opening hand is unmaterialized (R-02). Each card played from it is created on its `reveal` (R-03) and then moved (R-07).
- The opponent's resource is anonymous (R-02): it carries `to` [its seat] and only the face-down `exhausted`, and its `exhausted` change is kept (R-07).
- Step 4, `p1`: Bodhi Rook's reveals to [2] emit nothing (R-04). The `look` block keeps its targets, which are in the viewer's own hand.
- Step 4, `p2`: the reveals to [2] create New Tactics and Rebel Assault with `to` [1,2] (R-03, unmaterialized branch). The `look` block names cards in a hand that is not P2's, so it loses `targets` (R-09). The `discard` block is written after the move to the discard pile and keeps its target (W-66).
- Step 4, `public`: the reveals to [2] emit nothing. Rebel Assault appears only on its reveal to everyone.
- Step 6: P2's search cards are `to` [2]. In `p1` and `public` they are unmaterialized: the `search` and `draw` blocks lose `targets` and `options` (R-09), and their `remove` emits nothing (R-08).
- Step 7: in `p2`, New Tactics was known in P1's hand since step 4, so its `reveal` is emitted with the mapped id (R-03, known branch). Bodhi Rook going into the deck is a `remove` of a card in play, not in a hand, so step 0 does not apply.
- Steps 6 and 7: the Shield is a `token` block under the play that made it. The two searched cards that go to the bottom of P2's deck, and Bodhi Rook put on top of it, are `deck` blocks (`how` `bottom` and `top`), each written before its `remove` records (W-66). Only P2's file keeps the targets of the first: nobody else saw those cards.
- Step 7: the `choice` block keeps its `src` and its `text` ("Top of the deck"): the option a `choice` block chose was announced to both seats, and it stays in a redacted file while none of the block's references is dropped (R-09, W-54).
- Step 10: P1's regroup resource is a hand-to-resource move of a card the viewer never knew. In `p2` and `public`, step 0 applies but finds no known card in that hand, so it emits no `remove`; step 5 then creates an anonymous resource.

## Readings used by every vector

- **Header, `DECKS`, `CARDS` (R-11).** Every tag that SPEC §5.1 or §5.2 defines is kept except `Seed`, any other tag is dropped (W-67), and `Visibility` is rewritten. The viewer's own `DECKS` line is kept without `order`. The other line (both lines in `public`) keeps `p`, `leaders` and `base`, sets `complete` to `false`, and lists one `[id]` per distinct card id that this file's `create` and `reveal` records give to an entity of that seat, in the order this file first gives each, leaving out `TOKEN:` ids and the line's own leaders and base. `CARDS` keeps the `full` lines, in their order, whose id appears in this file's header, `DECKS` or `RECORDS`.
- **Empty `a`.** A `create` made by step 3 or step 5 for an entity that has no attributes (a hand card) carries no `a` key, rather than `"a":{}`.
- **Fresh ids (R-14).** Output ids are handed out 1, 2, 3, … in the order the output first uses them. An id removed by step 0, 3, 6 or 8 is never used again.
- **The game itself is illustrative.** Costs and resource payments are not modelled, decks are short, and some timing is simplified. The records, and what each profile may know, are what the vector tests.

## Records

Each line of `RECORDS` in `tiny.p1.swupgn`, with the step of SPEC §11.2 that produced it and the `full` record it came from. Entity ids in the "Step" column are `full` ids; ids in the "Record" column are this file's own.

| Line | Record | Step | From `full` line |
|---|---|---|---|
| 51 | `{"t":"set","e":"g","a":{"round":1,"phase":"setup","initiative":1,"initiativeTaken":false}}` | R-07 set of a known entity (full g) | 67 |
| 52 | `{"t":"set","e":"p1","a":{"deckCount":44,"handCount":3,"credits":0,"force":false}}` | R-07 set of a known entity (full p1) | 68 |
| 53 | `{"t":"set","e":"p2","a":{"deckCount":45,"handCount":2,"credits":0,"force":false}}` | R-07 set of a known entity (full p2) | 69 |
| 54 | `{"t":"create","e":1,"zone":"base","owner":1,"card":"SOR#026","a":{"kind":"base","damage":0,"hp":30}}` | R-01 create, audience "all" holds viewer (full 1) | 70 |
| 55 | `{"t":"create","e":2,"zone":"base","owner":1,"card":"SOR#005","a":{"kind":"leader","exhausted":false,"deployed"…` | R-01 create, audience "all" holds viewer (full 2) | 71 |
| 56 | `{"t":"create","e":3,"zone":"base","owner":2,"card":"SOR#029","a":{"kind":"base","damage":0,"hp":28}}` | R-01 create, audience "all" holds viewer (full 3) | 72 |
| 57 | `{"t":"create","e":4,"zone":"base","owner":2,"card":"SOR#010","a":{"kind":"leader","exhausted":false,"deployed"…` | R-01 create, audience "all" holds viewer (full 4) | 73 |
| 58 | `{"t":"block","id":1,"kind":"shuffle","p":1,"amount":0}` | R-09 block 1 (shuffle), every reference kept | 74 |
| 59 | `{"t":"block","id":2,"kind":"shuffle","p":2,"amount":0}` | R-09 block 2 (shuffle), every reference kept | 75 |
| 60 | `{"t":"create","e":5,"zone":"hand","owner":1,"card":"SOR#095","to":[1]}` | R-01 create, audience [1] holds viewer (full 5) | 76 |
| 61 | `{"t":"create","e":6,"zone":"hand","owner":1,"card":"HMW#218","to":[1]}` | R-01 create, audience [1] holds viewer (full 6) | 77 |
| 62 | `{"t":"create","e":7,"zone":"hand","owner":1,"card":"SOR#103","to":[1]}` | R-01 create, audience [1] holds viewer (full 7) | 78 |
| 63 | `{"t":"block","id":3,"kind":"draw","p":1,"targets":[5,6,7],"amount":3,"group":2}` | R-09 block 3 (draw), every reference kept | 81 |
| 64 | `{"t":"block","id":4,"kind":"draw","p":2,"amount":2,"group":2}` | R-09 block 4 (draw); targets element dropped (full 8 is unmaterialized); targets element dropped (full 9 is unmaterialized); targets removed: no element left | 82 |
| 65 | `{"t":"step","seq":0}` | R-10 step | 83 |
| 66 | `{"t":"block","id":5,"kind":"mulligan","p":1,"amount":0}` | R-09 block 5 (mulligan), every reference kept | 84 |
| 67 | `{"t":"block","id":6,"kind":"mulligan","p":2,"amount":0}` | R-09 block 6 (mulligan), every reference kept | 85 |
| 68 | `{"t":"step","seq":1}` | R-10 step | 86 |
| 69 | `{"t":"create","e":8,"zone":"resource","owner":1,"card":"SOR#060","to":[1],"a":{"exhausted":false}}` | R-01 create, audience [1] holds viewer (full 10) | 87 |
| 70 | `{"t":"create","e":9,"zone":"resource","owner":2,"to":[2],"a":{"exhausted":false}}` | R-02 anonymous create (full 11) | 88 |
| 71 | `{"t":"block","id":7,"kind":"resource","p":1,"targets":[8],"amount":1,"group":3}` | R-09 block 7 (resource), every reference kept | 89 |
| 72 | `{"t":"block","id":8,"kind":"resource","p":2,"amount":1,"group":3}` | R-09 block 8 (resource); targets element dropped (full 11 is anonymous); targets removed: no element left | 90 |
| 73 | `{"t":"set","e":"g","a":{"phase":"action","active":1}}` | R-07 set of a known entity (full g) | 91 |
| 74 | `{"t":"step","seq":2}` | R-10 step | 92 |
| 75 | `{"t":"reveal","e":5,"card":"SOR#095","to":"all"}` | R-03 reveal of a known entity (full 5) | 93 |
| 76 | `{"t":"set","e":5,"zone":"ground","a":{"kind":"unit","exhausted":true,"damage":0,"power":3,"hp":3}}` | R-07 set of a known entity (full 5) | 94 |
| 77 | `{"t":"block","id":9,"kind":"play","p":1,"src":5}` | R-09 block 9 (play), every reference kept | 95 |
| 78 | `{"t":"set","e":8,"a":{"exhausted":true}}` | R-07 set of a known entity (full 10) | 96 |
| 79 | `{"t":"set","e":"p1","a":{"handCount":2}}` | R-07 set of a known entity (full p1) | 97 |
| 80 | `{"t":"set","e":"g","a":{"active":2}}` | R-07 set of a known entity (full g) | 98 |
| 81 | `{"t":"step","seq":3}` | R-10 step | 99 |
| 82 | `{"t":"create","e":10,"zone":"hand","owner":2,"card":"SOR#201","to":"all"}` | R-03 reveal of an unmaterialized entity: fresh known create (full 8) | 100 |
| 83 | `{"t":"set","e":10,"zone":"ground","a":{"kind":"unit","exhausted":true,"damage":0,"power":3,"hp":3}}` | R-07 set of a known entity (full 8) | 101 |
| 84 | `{"t":"block","id":10,"kind":"play","p":2,"src":10}` | R-09 block 10 (play), every reference kept | 102 |
| 85 | `{"t":"set","e":9,"a":{"exhausted":true}}` | R-07 set of an anonymous entity (full 11), public attributes only | 103 |
| 86 | `{"t":"block","id":11,"kind":"trigger","p":2,"src":10,"parent":10}` | R-09 block 11 (trigger), every reference kept | 104 |
| 87 | `{"t":"block","id":12,"kind":"look","p":2,"src":10,"targets":[6,7],"amount":2,"parent":11}` | R-09 block 12 (look), every reference kept | 107 |
| 88 | `{"t":"reveal","e":7,"card":"SOR#103","to":"all"}` | R-03 reveal of a known entity (full 7) | 108 |
| 89 | `{"t":"set","e":7,"zone":"discard","a":{"kind":"event"}}` | R-07 set of a known entity (full 7) | 109 |
| 90 | `{"t":"block","id":13,"kind":"discard","p":1,"src":10,"targets":[7],"amount":1,"parent":11}` | R-09 block 13 (discard), every reference kept | 110 |
| 91 | `{"t":"set","e":"p1","a":{"handCount":1}}` | R-07 set of a known entity (full p1) | 111 |
| 92 | `{"t":"set","e":"p2","a":{"handCount":1}}` | R-07 set of a known entity (full p2) | 112 |
| 93 | `{"t":"set","e":"g","a":{"active":1}}` | R-07 set of a known entity (full g) | 113 |
| 94 | `{"t":"step","seq":4}` | R-10 step | 114 |
| 95 | `{"t":"block","id":14,"kind":"pass","p":1}` | R-09 block 14 (pass), every reference kept | 115 |
| 96 | `{"t":"set","e":"g","a":{"active":2}}` | R-07 set of a known entity (full g) | 116 |
| 97 | `{"t":"step","seq":5}` | R-10 step | 117 |
| 98 | `{"t":"create","e":11,"zone":"hand","owner":2,"card":"HMW#101","to":"all"}` | R-03 reveal of an unmaterialized entity: fresh known create (full 9) | 118 |
| 99 | `{"t":"set","e":11,"zone":"discard","a":{"kind":"event"}}` | R-07 set of a known entity (full 9) | 119 |
| 100 | `{"t":"block","id":15,"kind":"play","p":2,"src":11,"targets":[10]}` | R-09 block 15 (play), every reference kept | 120 |
| 101 | `{"t":"create","e":12,"zone":"ground","owner":2,"parent":10,"rel":"attached","card":"TOKEN:shield#8752877738","…` | R-01 create, audience "all" holds viewer (full 12) | 121 |
| 102 | `{"t":"block","id":16,"kind":"token","p":2,"src":11,"targets":[12],"amount":1,"parent":15}` | R-09 block 16 (token), every reference kept | 122 |
| 103 | `{"t":"block","id":17,"kind":"search","p":2,"src":11,"amount":3,"parent":15}` | R-09 block 17 (search); targets element dropped (full 15 is unmaterialized); targets removed: no element left; options element dropped (full 13 is unmaterialized); options element dropped (full 14 is unmaterialized); options element dropped (full 15 is unmaterialized); options removed: no element left | 126 |
| 104 | `{"t":"block","id":18,"kind":"draw","p":2,"src":11,"amount":1,"parent":15}` | R-09 block 18 (draw); targets element dropped (full 15 is unmaterialized); targets removed: no element left | 128 |
| 105 | `{"t":"block","id":19,"kind":"deck","p":2,"src":11,"amount":2,"how":"bottom","parent":15}` | R-09 block 19 (deck); targets element dropped (full 13 is unmaterialized); targets element dropped (full 14 is unmaterialized); targets removed: no element left | 129 |
| 106 | `{"t":"set","e":"p2","a":{"deckCount":44}}` | R-07 set of a known entity (full p2) | 132 |
| 107 | `{"t":"set","e":"g","a":{"active":1}}` | R-07 set of a known entity (full g) | 133 |
| 108 | `{"t":"step","seq":6}` | R-10 step | 134 |
| 109 | `{"t":"reveal","e":6,"card":"HMW#218","to":"all"}` | R-03 reveal of a known entity (full 6) | 135 |
| 110 | `{"t":"set","e":6,"zone":"discard","a":{"kind":"event"}}` | R-07 set of a known entity (full 6) | 136 |
| 111 | `{"t":"block","id":20,"kind":"play","p":1,"src":6,"targets":[10]}` | R-09 block 20 (play), every reference kept | 137 |
| 112 | `{"t":"block","id":21,"kind":"choice","p":2,"src":6,"parent":20,"text":"Top of the deck"}` | R-09 block 21 (choice), every reference kept, so its `text` (the option chosen) is kept too | 138 |
| 113 | `{"t":"block","id":22,"kind":"defeat","p":1,"src":6,"targets":[12],"parent":20}` | R-09 block 22 (defeat), every reference kept | 139 |
| 114 | `{"t":"remove","e":12}` | R-08 remove (full 12) | 140 |
| 115 | `{"t":"block","id":23,"kind":"deck","p":2,"src":6,"targets":[10],"amount":1,"how":"top","parent":20}` | R-09 block 23 (deck), every reference kept | 141 |
| 116 | `{"t":"remove","e":10}` | R-08 remove (full 8) | 142 |
| 117 | `{"t":"set","e":"p1","a":{"handCount":0}}` | R-07 set of a known entity (full p1) | 143 |
| 118 | `{"t":"set","e":"p2","a":{"deckCount":45}}` | R-07 set of a known entity (full p2) | 144 |
| 119 | `{"t":"set","e":"g","a":{"active":2}}` | R-07 set of a known entity (full g) | 145 |
| 120 | `{"t":"step","seq":7}` | R-10 step | 146 |
| 121 | `{"t":"block","id":24,"kind":"pass","p":2}` | R-09 block 24 (pass), every reference kept | 147 |
| 122 | `{"t":"set","e":"g","a":{"active":1}}` | R-07 set of a known entity (full g) | 148 |
| 123 | `{"t":"step","seq":8}` | R-10 step | 149 |
| 124 | `{"t":"block","id":25,"kind":"pass","p":1}` | R-09 block 25 (pass), every reference kept | 150 |
| 125 | `{"t":"block","id":26,"kind":"regroup"}` | R-09 block 26 (regroup), every reference kept | 151 |
| 126 | `{"t":"create","e":13,"zone":"hand","owner":1,"card":"SOR#210","to":[1]}` | R-01 create, audience [1] holds viewer (full 16) | 152 |
| 127 | `{"t":"create","e":14,"zone":"hand","owner":1,"card":"SOR#211","to":[1]}` | R-01 create, audience [1] holds viewer (full 17) | 153 |
| 128 | `{"t":"block","id":27,"kind":"draw","p":1,"targets":[13,14],"amount":2,"parent":26,"group":1}` | R-09 block 27 (draw), every reference kept | 156 |
| 129 | `{"t":"block","id":28,"kind":"draw","p":2,"amount":2,"parent":26,"group":1}` | R-09 block 28 (draw); targets element dropped (full 18 is unmaterialized); targets element dropped (full 19 is unmaterialized); targets removed: no element left | 157 |
| 130 | `{"t":"set","e":"p1","a":{"deckCount":42,"handCount":2}}` | R-07 set of a known entity (full p1) | 158 |
| 131 | `{"t":"set","e":"p2","a":{"deckCount":43,"handCount":3}}` | R-07 set of a known entity (full p2) | 159 |
| 132 | `{"t":"set","e":"g","a":{"phase":"regroup","active":null}}` | R-07 set of a known entity (full g) | 160 |
| 133 | `{"t":"step","seq":9}` | R-10 step | 161 |
| 134 | `{"t":"block","id":29,"kind":"resource","p":1,"targets":[13],"amount":1,"parent":26}` | R-09 block 29 (resource), every reference kept | 162 |
| 135 | `{"t":"set","e":13,"zone":"resource","a":{"exhausted":true}}` | R-07 set of a known entity (full 16) | 163 |
| 136 | `{"t":"set","e":"p1","a":{"handCount":1}}` | R-07 set of a known entity (full p1) | 164 |
| 137 | `{"t":"step","seq":10}` | R-10 step | 165 |

## `full` records that emit nothing

- `full` line 79: R-02 nothing: full 8 unmaterialized
- `full` line 80: R-02 nothing: full 9 unmaterialized
- `full` line 105: R-04 nothing (full 6)
- `full` line 106: R-04 nothing (full 7)
- `full` line 123: R-02 nothing: full 13 unmaterialized
- `full` line 124: R-02 nothing: full 14 unmaterialized
- `full` line 125: R-02 nothing: full 15 unmaterialized
- `full` line 127: R-05 nothing (full 15)
- `full` line 130: R-08 nothing: unmaterialized (full 13)
- `full` line 131: R-08 nothing: unmaterialized (full 14)
- `full` line 154: R-02 nothing: full 18 unmaterialized
- `full` line 155: R-02 nothing: full 19 unmaterialized
