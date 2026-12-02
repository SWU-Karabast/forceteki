# `zone-order.public.swupgn`

This file is `zone-order.full.swupgn` redacted by SPEC §11 for nobody (`public`): a seat is in an audience only when it is `"all"`. These notes are informative; the vector files are the normative part. The `full` file was built by a script that tracks every place, so the numbers are not hand-typed. This file and its boards come from the reference redactor and applier. The lines these notes quote were then read against SPEC §11 by hand; the rest was not.

## Scenario

The order of the cards in every zone (`pos`, SPEC §7.3, W-68), and who is shown it (§10.3, R-18). Every card and token of the `full` file has a place, and both seats carry `deckOrder` (W-69). Entity ids below are the `full` file's.

| Step | What happens | What it shows about places |
|---|---|---|
| 0 | Setup: bases, leaders and four cards each. | A base zone holds the base at place 0 and the leader at place 1. Each hand holds places 0 to 3. Each seat's `deckOrder` lists its 8 remaining cards, top first. |
| 1 | Both seats keep. | |
| 2 | Each seat resources its second and fourth card. | A card that leaves the middle of a hand moves the cards after it down a place: the third card goes to place 1. The resource row fills from place 0. |
| 3 | P1 plays Battlefield Marine (`full` 5) from place 0 of its hand to place 0 of its ground arena. | The `full` `set` carries no `pos`: the number did not change. |
| 4 | P2 passes. | |
| 5 | P1 plays Distant Patroller (`full` 7). P1's hand is empty. | |
| 6 | P2 plays Cantina Bouncer (`full` 9), which returns Battlefield Marine to P1's hand (a `return` block before the move, W-66). | The Marine goes from place 0 of the arena to place 0 of the hand, so again the `full` `set` carries no `pos`. |
| 7 | P1 plays Battlefield Marine again. | |
| 8 | P2 plays Keep Fighting (`full` 11) to ready Cantina Bouncer. | The event is the bottom card of P2's discard pile: place 0. |
| 9, 10 | Both seats pass. Regroup: each seat draws 2 (CR 5.5.1.b). | `deckOrder` loses its top two cards. |
| 11 | Each seat resources one card, face down and exhausted: P1 its first, P2 its second (CR 5.5.1.c). Then every card readies (CR 5.5.1.d), and round 2 begins. | The resource rows grow to places 0 to 2. P1's other card moves down to place 0. |
| 12 | P1 plays a second Battlefield Marine (`full` 14). | It takes place 1 of the ground arena, after the first. |
| 13 | Cantina Bouncer attacks P1's base for 3. | |
| 14 | P1 passes. | |
| 15 | P2 plays a second Keep Fighting (`full` 15). | It lands on top of the first: place 1 of the discard pile. |

Costs and resource payments are not modelled, and the decks are short. Every card does what its text says.

## The redaction in brief

- **No hand has a place.** Every hand is hidden in a `public` file, so no entity in a hand carries `pos`: not when it is revealed there before being played (R-03), and not when a known card returns there (step 6, `"pos":null`).
- **Both resource rows are anonymous and ordered** (R-02, R-05): each face-down resource has its place.
- **Arenas, base zones and discard piles keep every place**: they are public.
- **`deckOrder` is gone** (§11.1), and both `DECKS` lines are partial with no `order` (R-11).
