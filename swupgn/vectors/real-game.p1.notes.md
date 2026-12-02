# `real-game.p1.swupgn`

This file is `real-game.full.swupgn` redacted by SPEC §11 for seat 1 (`perspective:1`). These notes are informative; the vector files are the normative part.

## Scenario

A whole game of Star Wars Unlimited, from the setup to a defeated base. The Karabast engine (forceteki) played it with blocks written (`Engine` names the build), and its writer produced `real-game.full.swupgn`. No vector before this one is a real game, and each of them shows a few rules. This one shows the rules working together over 114 steps and 7 rounds, with 31 block kinds. The game was scripted, move by move, in `test/server/swupgn-writer/RealGameVector.spec.ts` in the engine's repository. Its decks are stacked so that the seeded opening shuffle deals the planned cards. Running that spec with `SWUPGN_VECTOR_OUT=<dir>` writes these files again, byte for byte. Only `GameId`, `Date` and `EndDate`, which differ on every run, are pinned. The file holds no identifying data ([W-56]): the players are the test harness's `player1` and `player2`, so `P1Id` and `P2Id` are pseudonyms of those names ([W-57]).

P1 plays Sabine Wren (Galvanized Revolutionary) on Chopper Base; P2 plays Emperor Palpatine (Galactic Ruler) on Echo Base.

| Round | What happens |
|---|---|
| Setup | P1 wins the flip and chooses itself for the initiative (a `choice` block). Each deck is shuffled and each seat draws 6. Both keep (a `mulligan` block each, `amount` 0). Each resources 2. |
| 1 | P1 plays Daring Raid at P2's base. P2 plays a TIE/ln Fighter and then Tactical Advantage on it, a lasting effect (an `effect` entity, `duration` `phase`). P2 claims the initiative (`initiative`). Regroup: `regroup`, draws, resources. |
| 2 | P2's Snowtrooper Lieutenant has its When Played make the TIE attack P1's base. P1 plays Leia Organa (Defiant Princess) and chooses to ready a resource (a `choice` with its `text`). P1 plays Lothal Insurgent: P2 draws and then discards a card at random (`discard`, `how` `random`). |
| 3 | P2's Take Captive has the Lieutenant capture Leia (`capture`, `via` the guard). P1 deploys Sabine (`deploy`). Palpatine's action costs a defeated TIE (`defeat`, `how` `cost`): it deals 1 damage and draws. P1's Guerilla Soldier deals 3 indirect damage, and P2 puts it all on its base. Lothal Insurgent defeats the Lieutenant, and Leia is rescued (`rescue`). Sabine's On Attack (`trigger`) damages the base before her combat damage. |
| 4 | P2 plays Superlaser Technician. P1's Sneak Attack plays Wampa, which defeats the Technician with damage to spare (`how` `excess`). The Technician's When Defeated puts it into P2's resources. P1 plays a second Leia: the unique rule defeats the first one (`defeat`, `how` `unique`), and the new Leia exhausts a unit. P2's Repair heals its base (`heal`). At the regroup, Sneak Attack's delayed effect defeats Wampa (`how` `effect`). |
| 5 | P1 skips its resource. P2's Regional Governor names Open Fire (`name`), a restriction that lasts while it is in play. P1 plays K-2SO. Units attack. |
| 6 | P2 plays an AT-ST, which P1's Waylay returns to P2's hand (`return`). K-2SO defeats the Governor with excess damage to the base. |
| 7 | P2 plays the AT-ST again. P1's Don't Get Cocky reveals three cards from the top of P1's deck one at a time, each a new entity seen by both seats (`look`, then [W-22]), and the player chooses after each (`choice`). It deals 6 damage, and the cards go to the bottom (`deck`). Palpatine defeats the AT-ST to pay his action. Sabine attacks: her On Attack and then her combat damage take P2's base to 30. `gameEnd` with `how` `base`, and `Result` `P1`. |

## The redaction in brief

- P2's opening hand and every card P2 draws are unmaterialized (R-02). A card P2 plays from its hand is created on its `reveal` (R-03).
- P2's `draw` blocks lose `targets` (R-09), and so does every block that names a card in P2's hand.
- P2's resources are anonymous (R-02). When one of them changes zone, its `remove` is emitted (R-06), so this file has one more `remove` than `full`.
- The `name` block keeps its `text`, Open Fire, as every profile does (W-54).
- The cards Don't Get Cocky reveals are revealed to everyone, so they keep their identity here.
