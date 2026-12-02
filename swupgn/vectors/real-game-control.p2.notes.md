# `real-game-control.p2.swupgn`

This file is `real-game-control.full.swupgn` redacted by SPEC §11 for seat 2 (`perspective:2`). These notes are informative; the vector files are the normative part.

## Scenario

A second whole game of Star Wars Unlimited, played by the Karabast engine (forceteki) with blocks written, like `real-game`. Where `real-game` has no `token`, `control` or `search` block, this game has each of them: tokens given to units and a Shield, control taken and given back, and a search of a deck. It runs over 91 steps and 7 rounds, with 21 block kinds. It was scripted, move by move, in `test/server/swupgn-writer/RealGameVector.spec.ts` in the engine's repository. Its decks are stacked so that the seeded opening shuffle deals the planned cards. Running that spec with `SWUPGN_VECTOR_OUT=<dir>` writes these files again, byte for byte. Only `GameId`, `Date` and `EndDate`, which differ on every run, are pinned. The file holds no identifying data ([W-56]): the players are the test harness's `player1` and `player2`, so `P1Id` and `P2Id` are pseudonyms of those names ([W-57]).

P1 plays Grand Moff Tarkin (Oversector Governor) on Energy Conversion Lab; P2 plays Han Solo (Audacious Smuggler) on Jedha City.

| Round | What happens |
|---|---|
| Setup | P1 wins the flip and chooses itself for the initiative (a `choice` block). Each deck is shuffled and each seat draws 6. Both keep (`mulligan`, `amount` 0). Each resources 2. |
| 1 | P1 plays Seasoned Shoretrooper and P2 plays Rebel Pathfinder. Both pass. |
| 2 | P1's General Tagge gives an Experience token to the Shoretrooper (`token`, a token entity attached to the unit). P2's Bodhi Rook looks at P1's hand (`look`) and discards Tactical Advantage from it (`discard`). Each seat attacks the other's base. |
| 3 | Tarkin's action (`ability`) gives Tagge an Experience token. P2's Moment of Peace gives Bodhi a Shield (`token`). P1's Snowtrooper Lieutenant has the Shoretrooper attack Bodhi: the Shield prevents the damage (`damage`, `amount` 0) and is defeated. Both seats attack. |
| 4 | P1's Traitorous takes control of the Pathfinder (`control`). Han Solo's action puts Wilderness Fighter from P2's hand into the resource row and readies it (`ready`), with a delayed effect (an `effect` entity, `duration` `delayed`). The Pathfinder attacks for P1. P2 plays Smuggler's Aid from its resources with Smuggle and heals its base (`heal`). Tagge and Bodhi defeat each other. P2 plays Fleet Lieutenant. |
| 5 | As the action phase starts, Han's delayed effect defeats one of P2's resources (`trigger`, then `defeat` with `how` `effect`). P1's Search Your Feelings searches its deck (`search`, with `options` and the card taken) and shuffles it (`shuffle`). P2's Change of Heart takes control of the Shoretrooper (`control`), which attacks for P2. At the regroup, Change of Heart's delayed effect gives it back (`regroup`, then a `trigger` that is its child, then `control`). |
| 6 | P1 plays an AT-ST and P2 plays K-2SO. The Shoretrooper and K-2SO defeat each other, and the Shoretrooper's Experience token is defeated with it. K-2SO's When Defeated: P2 chooses that P1 discards a card (`choice` with its `text`, a child of the trigger), and P1 discards an AT-ST (`discard`). |
| 7 | The AT-ST attacks P2's base. Jedha City's Epic Action (an `ability` of a base) gives the Pathfinder -4/-0 for the phase. The Snowtrooper Lieutenant takes P2's base to 25. `gameEnd` with `how` `base`, and `Result` `P1`. |

## The redaction in brief

- P1's opening hand and every card P1 draws are unmaterialized (R-02). A card P1 plays from its hand is created on its `reveal` (R-03).
- Bodhi Rook shows P2 the cards in P1's hand: they are created here, known to P2. The `look` block still loses its `targets`, because they name cards in a hand that is not P2's when the block applies (R-09; the note in [§10.3](../SPEC.md#103-what-a-viewer-can-track) on losing track). The `discard` that follows keeps its target: it is written after the card reaches the discard pile ([W-66]).
- P1's `search` loses `targets` and `options`: they name cards in P1's deck that P2 never saw (R-02, R-09).
- P1's resources are anonymous. A resource that changes zone has its `remove` emitted (R-06).
