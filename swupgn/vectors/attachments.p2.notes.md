# `attachments.p2.swupgn`

This file is `attachments.full.swupgn` redacted by SPEC §11 for seat 2 (`perspective:2`). These notes are hand-reviewed and informative; the vector files are the normative part.

## Scenario

Relations (`attached`, `pilot`, `captured`), `controller` different from `owner`, and an anonymous entity that changes zone.

| Step | What happens |
|---|---|
| 0 | Setup (`g.phase` `setup`): bases, leaders and opening hands. Each deck is shuffled (a `shuffle` block per seat) and each seat draws its opening hand (a `draw` block per seat, sharing a `group`). |
| 1 | The mulligan decision, made by both seats in one step (W-39): both keep, a `mulligan` block each with `amount` 0. |
| 2 | The opening resources, chosen by both seats in one step, P1 (which has the initiative) first. A `resource` block each, sharing a `group` (W-65). The action phase begins: `g.phase` becomes `action` and `g.active` 1. |
| 3 | P1 plays Battlefield Marine (`SOR#095`, `full` 5). |
| 5 | P1 plays Academy Training (`SOR#120`, `full` 6) on the Marine: `parent` 5, `rel` `attached`. |
| 7 | P1 plays Clan Wren Rescuer (`SHD#040`). Its When Played gives the Marine an Experience token (`full` 21). |
| 8 | P2 plays Pre Vizsla (`SHD#142`, `full` 13). His When Played takes control of Academy Training and attaches it to him: `controller` 2, `parent` 13, `owner` still 1. A `control` block names the upgrade. |
| 9 | P1 plays a second Academy Training (`full` 8, same card id as `full` 6) on the Marine. |
| 10 | P2 plays Bamboozle (`SOR#199`) on the Marine: the second Academy Training returns to its owner's hand (`parent: null`, `rel: null`, W-34) and the Experience token is removed (W-25). A `return` block names the upgrade, written before its move (W-66); the token reaches no hand and is in no `return` block. |
| 11 | P1 plays the Fortify upgrade Alliance Shield Generator (`HMW#081`) on P1's base: `zone` `base`, `parent` 1. |
| 12 | P2 plays Discerning Veteran (`SHD#120`, `full` 15), which captures the Marine: `zone` `captured`, `parent` 15, `rel` `captured` (W-28). |
| 13 | P1 plays Republic Y-Wing (`JTL#212`, `full` 10). |
| 15 | P1 deploys Asajj Ventress (`JTL#001`, `full` 2) as a pilot on the Y-Wing: `zone` `space`, `parent` 10, `rel` `pilot`. The Y-Wing becomes a leader unit with Grit. |
| 17 | P1 plays Eject (`JTL#126`): Asajj detaches and moves to ground as an exhausted unit. P1 draws a card. |
| 19 | P1 plays Dragon's Might (`HMW#102`) on Discerning Veteran. The Marine is rescued first (detached before its captor moves, W-30), then the Veteran goes to the discard pile. |
| 20 | P2 uses Bail Organa (`SEC#008`): a P2 resource returns to P2's hand, and the top card of P2's deck becomes a resource. A `return` block and a `resource` block record them; `p1` and `public` drop the `return` block's `targets`, because the resource is anonymous there. |

Steps 0 and 1 are the setup decisions (mulligans, then opening resources: both seats in one step each, W-39); steps 4, 6, 14, 16 and 18 are passes by P2. Every step carries `ms` (R-10 copies it unchanged).

## The point of the vector

- Every `parent` is mapped through the id map (§11.1). Each upgrade's host is created before the upgrade moves onto it, in all four files.
- The upgrade returned to P1's hand at step 10 was public, so it stays known in P1's hand for P2 and in `public` (§10.2). Nothing leaves that hand face down afterwards, so it is still there at the last step.
- Step 20 in `p1` and `public`: the returned resource is anonymous and changes zone. Step 6 removes it, and step 5 then emits nothing because `hand` is count-only for the opponent. The new resource is a fresh anonymous entity (R-02).

## Readings used by every vector

- **Header, `DECKS`, `CARDS` (R-11).** Every tag that SPEC §5.1 or §5.2 defines is kept except `Seed`, any other tag is dropped (W-67), and `Visibility` is rewritten. The viewer's own `DECKS` line is kept without `order`. The other line (both lines in `public`) keeps `p`, `leaders` and `base`, sets `complete` to `false`, and lists one `[id]` per distinct card id that this file's `create` and `reveal` records give to an entity of that seat, in the order this file first gives each, leaving out `TOKEN:` ids and the line's own leaders and base. `CARDS` keeps the `full` lines, in their order, whose id appears in this file's header, `DECKS` or `RECORDS`.
- **Empty `a`.** A `create` made by step 3 or step 5 for an entity that has no attributes (a hand card) carries no `a` key, rather than `"a":{}`.
- **Fresh ids (R-14).** Output ids are handed out 1, 2, 3, … in the order the output first uses them. An id removed by step 0, 3, 6 or 8 is never used again.
- **The game itself is illustrative.** Costs and resource payments are not modelled, decks are short, and some timing is simplified. The records, and what each profile may know, are what the vector tests.

## Records

Each line of `RECORDS` in `attachments.p2.swupgn`, with the step of SPEC §11.2 that produced it and the `full` record it came from. Entity ids in the "Step" column are `full` ids; ids in the "Record" column are this file's own.

| Line | Record | Step | From `full` line |
|---|---|---|---|
| 49 | `{"t":"set","e":"g","a":{"round":1,"phase":"setup","initiative":1,"initiativeTaken":false}}` | R-07 set of a known entity (full g) | 52 |
| 50 | `{"t":"set","e":"p1","a":{"deckCount":20,"handCount":8,"credits":0,"force":false}}` | R-07 set of a known entity (full p1) | 53 |
| 51 | `{"t":"set","e":"p2","a":{"deckCount":24,"handCount":4,"credits":0,"force":false}}` | R-07 set of a known entity (full p2) | 54 |
| 52 | `{"t":"create","e":1,"zone":"base","owner":1,"card":"SOR#026","a":{"kind":"base","damage":0,"hp":30}}` | R-01 create, audience "all" holds viewer (full 1) | 55 |
| 53 | `{"t":"create","e":2,"zone":"base","owner":1,"card":"JTL#001","a":{"kind":"leader","exhausted":false,"deployed"…` | R-01 create, audience "all" holds viewer (full 2) | 56 |
| 54 | `{"t":"create","e":3,"zone":"base","owner":2,"card":"SOR#029","a":{"kind":"base","damage":0,"hp":28}}` | R-01 create, audience "all" holds viewer (full 3) | 57 |
| 55 | `{"t":"create","e":4,"zone":"base","owner":2,"card":"SEC#008","a":{"kind":"leader","exhausted":false,"deployed"…` | R-01 create, audience "all" holds viewer (full 4) | 58 |
| 56 | `{"t":"block","id":1,"kind":"shuffle","p":1,"amount":0}` | R-09 block 1 (shuffle), every reference kept | 59 |
| 57 | `{"t":"block","id":2,"kind":"shuffle","p":2,"amount":0}` | R-09 block 2 (shuffle), every reference kept | 60 |
| 58 | `{"t":"create","e":5,"zone":"hand","owner":2,"card":"SHD#142","to":[2]}` | R-01 create, audience [2] holds viewer (full 13) | 69 |
| 59 | `{"t":"create","e":6,"zone":"hand","owner":2,"card":"SOR#199","to":[2]}` | R-01 create, audience [2] holds viewer (full 14) | 70 |
| 60 | `{"t":"create","e":7,"zone":"hand","owner":2,"card":"SHD#120","to":[2]}` | R-01 create, audience [2] holds viewer (full 15) | 71 |
| 61 | `{"t":"create","e":8,"zone":"hand","owner":2,"card":"SOR#130","to":[2]}` | R-01 create, audience [2] holds viewer (full 16) | 72 |
| 62 | `{"t":"block","id":3,"kind":"draw","p":1,"amount":8,"group":1}` | R-09 block 3 (draw); targets element dropped (full 5 is unmaterialized); targets element dropped (full 6 is unmaterialized); targets element dropped (full 7 is unmaterialized); targets element dropped (full 8 is unmaterialized); targets element dropped (full 9 is unmaterialized); targets element dropped (full 10 is unmaterialized); targets element dropped (full 11 is unmaterialized); targets element dropped (full 12 is unmaterialized); targets removed: no element left | 73 |
| 63 | `{"t":"block","id":4,"kind":"draw","p":2,"targets":[5,6,7,8],"amount":4,"group":1}` | R-09 block 4 (draw), every reference kept | 74 |
| 64 | `{"t":"step","seq":0,"ms":0}` | R-10 step | 75 |
| 65 | `{"t":"block","id":5,"kind":"mulligan","p":1,"amount":0}` | R-09 block 5 (mulligan), every reference kept | 76 |
| 66 | `{"t":"block","id":6,"kind":"mulligan","p":2,"amount":0}` | R-09 block 6 (mulligan), every reference kept | 77 |
| 67 | `{"t":"step","seq":1,"ms":0}` | R-10 step | 78 |
| 68 | `{"t":"create","e":9,"zone":"resource","owner":1,"to":[1],"a":{"exhausted":false}}` | R-02 anonymous create (full 17) | 79 |
| 69 | `{"t":"create","e":10,"zone":"resource","owner":1,"to":[1],"a":{"exhausted":false}}` | R-02 anonymous create (full 18) | 80 |
| 70 | `{"t":"create","e":11,"zone":"resource","owner":2,"card":"SOR#062","to":[2],"a":{"exhausted":false}}` | R-01 create, audience [2] holds viewer (full 19) | 81 |
| 71 | `{"t":"create","e":12,"zone":"resource","owner":2,"card":"SOR#064","to":[2],"a":{"exhausted":false}}` | R-01 create, audience [2] holds viewer (full 20) | 82 |
| 72 | `{"t":"block","id":7,"kind":"resource","p":1,"amount":2,"group":2}` | R-09 block 7 (resource); targets element dropped (full 17 is anonymous); targets element dropped (full 18 is anonymous); targets removed: no element left | 83 |
| 73 | `{"t":"block","id":8,"kind":"resource","p":2,"targets":[11,12],"amount":2,"group":2}` | R-09 block 8 (resource), every reference kept | 84 |
| 74 | `{"t":"set","e":"g","a":{"phase":"action","active":1}}` | R-07 set of a known entity (full g) | 85 |
| 75 | `{"t":"step","seq":2,"ms":0}` | R-10 step | 86 |
| 76 | `{"t":"create","e":13,"zone":"hand","owner":1,"card":"SOR#095","to":"all"}` | R-03 reveal of an unmaterialized entity: fresh known create (full 5) | 87 |
| 77 | `{"t":"set","e":13,"zone":"ground","a":{"kind":"unit","exhausted":true,"damage":0,"power":3,"hp":3}}` | R-07 set of a known entity (full 5) | 88 |
| 78 | `{"t":"block","id":9,"kind":"play","p":1,"src":13}` | R-09 block 9 (play), every reference kept | 89 |
| 79 | `{"t":"set","e":"p1","a":{"handCount":7}}` | R-07 set of a known entity (full p1) | 90 |
| 80 | `{"t":"set","e":"g","a":{"active":2}}` | R-07 set of a known entity (full g) | 91 |
| 81 | `{"t":"step","seq":3,"ms":6100}` | R-10 step | 92 |
| 82 | `{"t":"block","id":10,"kind":"pass","p":2}` | R-09 block 10 (pass), every reference kept | 93 |
| 83 | `{"t":"set","e":"g","a":{"active":1}}` | R-07 set of a known entity (full g) | 94 |
| 84 | `{"t":"step","seq":4,"ms":9400}` | R-10 step | 95 |
| 85 | `{"t":"create","e":14,"zone":"hand","owner":1,"card":"SOR#120","to":"all"}` | R-03 reveal of an unmaterialized entity: fresh known create (full 6) | 96 |
| 86 | `{"t":"set","e":14,"zone":"ground","parent":13,"rel":"attached","a":{"kind":"upgrade"}}` | R-07 set of a known entity (full 6) | 97 |
| 87 | `{"t":"block","id":11,"kind":"play","p":1,"src":14,"targets":[13]}` | R-09 block 11 (play), every reference kept | 98 |
| 88 | `{"t":"set","e":13,"a":{"power":5,"hp":5}}` | R-07 set of a known entity (full 5) | 99 |
| 89 | `{"t":"set","e":"p1","a":{"handCount":6}}` | R-07 set of a known entity (full p1) | 100 |
| 90 | `{"t":"set","e":"g","a":{"active":2}}` | R-07 set of a known entity (full g) | 101 |
| 91 | `{"t":"step","seq":5,"ms":15800}` | R-10 step | 102 |
| 92 | `{"t":"block","id":12,"kind":"pass","p":2}` | R-09 block 12 (pass), every reference kept | 103 |
| 93 | `{"t":"set","e":"g","a":{"active":1}}` | R-07 set of a known entity (full g) | 104 |
| 94 | `{"t":"step","seq":6,"ms":18000}` | R-10 step | 105 |
| 95 | `{"t":"create","e":15,"zone":"hand","owner":1,"card":"SHD#040","to":"all"}` | R-03 reveal of an unmaterialized entity: fresh known create (full 7) | 106 |
| 96 | `{"t":"set","e":15,"zone":"ground","a":{"kind":"unit","exhausted":true,"damage":0,"power":1,"hp":2}}` | R-07 set of a known entity (full 7) | 107 |
| 97 | `{"t":"block","id":13,"kind":"play","p":1,"src":15}` | R-09 block 13 (play), every reference kept | 108 |
| 98 | `{"t":"block","id":14,"kind":"trigger","p":1,"src":15,"targets":[13],"parent":13}` | R-09 block 14 (trigger), every reference kept | 109 |
| 99 | `{"t":"create","e":16,"zone":"ground","owner":1,"parent":13,"rel":"attached","card":"TOKEN:experience#200786844…` | R-01 create, audience "all" holds viewer (full 21) | 110 |
| 100 | `{"t":"block","id":15,"kind":"token","p":1,"src":15,"targets":[16],"amount":1,"parent":14}` | R-09 block 15 (token), every reference kept | 111 |
| 101 | `{"t":"set","e":13,"a":{"power":6,"hp":6}}` | R-07 set of a known entity (full 5) | 112 |
| 102 | `{"t":"set","e":"p1","a":{"handCount":5}}` | R-07 set of a known entity (full p1) | 113 |
| 103 | `{"t":"set","e":"g","a":{"active":2}}` | R-07 set of a known entity (full g) | 114 |
| 104 | `{"t":"step","seq":7,"ms":24500}` | R-10 step | 115 |
| 105 | `{"t":"reveal","e":5,"card":"SHD#142","to":"all"}` | R-03 reveal of a known entity (full 13) | 116 |
| 106 | `{"t":"set","e":5,"zone":"ground","a":{"kind":"unit","exhausted":true,"damage":0,"power":8,"hp":7}}` | R-07 set of a known entity (full 13) | 117 |
| 107 | `{"t":"block","id":16,"kind":"play","p":2,"src":5}` | R-09 block 16 (play), every reference kept | 118 |
| 108 | `{"t":"block","id":17,"kind":"trigger","p":2,"src":5,"targets":[14],"parent":16}` | R-09 block 17 (trigger), every reference kept | 119 |
| 109 | `{"t":"block","id":18,"kind":"control","p":2,"src":5,"targets":[14],"parent":17}` | R-09 block 18 (control), every reference kept | 120 |
| 110 | `{"t":"set","e":14,"controller":2,"parent":5,"rel":"attached"}` | R-07 set of a known entity (full 6) | 121 |
| 111 | `{"t":"set","e":13,"a":{"power":4,"hp":4}}` | R-07 set of a known entity (full 5) | 122 |
| 112 | `{"t":"set","e":5,"a":{"power":10,"hp":9}}` | R-07 set of a known entity (full 13) | 123 |
| 113 | `{"t":"set","e":"p2","a":{"handCount":3}}` | R-07 set of a known entity (full p2) | 124 |
| 114 | `{"t":"set","e":"g","a":{"active":1}}` | R-07 set of a known entity (full g) | 125 |
| 115 | `{"t":"step","seq":8,"ms":33900}` | R-10 step | 126 |
| 116 | `{"t":"create","e":17,"zone":"hand","owner":1,"card":"SOR#120","to":"all"}` | R-03 reveal of an unmaterialized entity: fresh known create (full 8) | 127 |
| 117 | `{"t":"set","e":17,"zone":"ground","parent":13,"rel":"attached","a":{"kind":"upgrade"}}` | R-07 set of a known entity (full 8) | 128 |
| 118 | `{"t":"block","id":19,"kind":"play","p":1,"src":17,"targets":[13]}` | R-09 block 19 (play), every reference kept | 129 |
| 119 | `{"t":"set","e":13,"a":{"power":6,"hp":6}}` | R-07 set of a known entity (full 5) | 130 |
| 120 | `{"t":"set","e":"p1","a":{"handCount":4}}` | R-07 set of a known entity (full p1) | 131 |
| 121 | `{"t":"set","e":"g","a":{"active":2}}` | R-07 set of a known entity (full g) | 132 |
| 122 | `{"t":"step","seq":9,"ms":38200}` | R-10 step | 133 |
| 123 | `{"t":"reveal","e":6,"card":"SOR#199","to":"all"}` | R-03 reveal of a known entity (full 14) | 134 |
| 124 | `{"t":"set","e":6,"zone":"discard","a":{"kind":"event"}}` | R-07 set of a known entity (full 14) | 135 |
| 125 | `{"t":"block","id":20,"kind":"play","p":2,"src":6,"targets":[13]}` | R-09 block 20 (play), every reference kept | 136 |
| 126 | `{"t":"block","id":21,"kind":"return","p":1,"src":6,"targets":[17],"amount":1,"parent":20}` | R-09 block 21 (return), every reference kept | 137 |
| 127 | `{"t":"set","e":17,"zone":"hand","parent":null,"rel":null}` | R-07 set of a known entity (full 8) | 138 |
| 128 | `{"t":"remove","e":16}` | R-08 remove (full 21) | 139 |
| 129 | `{"t":"set","e":13,"a":{"power":3,"hp":3}}` | R-07 set of a known entity (full 5) | 140 |
| 130 | `{"t":"set","e":"p1","a":{"handCount":5}}` | R-07 set of a known entity (full p1) | 141 |
| 131 | `{"t":"set","e":"p2","a":{"handCount":2}}` | R-07 set of a known entity (full p2) | 142 |
| 132 | `{"t":"set","e":"g","a":{"active":1}}` | R-07 set of a known entity (full g) | 143 |
| 133 | `{"t":"step","seq":10,"ms":45000}` | R-10 step | 144 |
| 134 | `{"t":"create","e":18,"zone":"hand","owner":1,"card":"HMW#081","to":"all"}` | R-03 reveal of an unmaterialized entity: fresh known create (full 9) | 145 |
| 135 | `{"t":"set","e":18,"zone":"base","parent":1,"rel":"attached","a":{"kind":"upgrade"}}` | R-07 set of a known entity (full 9) | 146 |
| 136 | `{"t":"block","id":22,"kind":"play","p":1,"src":18,"targets":[1]}` | R-09 block 22 (play), every reference kept | 147 |
| 137 | `{"t":"set","e":"p1","a":{"handCount":4}}` | R-07 set of a known entity (full p1) | 148 |
| 138 | `{"t":"set","e":"g","a":{"active":2}}` | R-07 set of a known entity (full g) | 149 |
| 139 | `{"t":"step","seq":11,"ms":49700}` | R-10 step | 150 |
| 140 | `{"t":"reveal","e":7,"card":"SHD#120","to":"all"}` | R-03 reveal of a known entity (full 15) | 151 |
| 141 | `{"t":"set","e":7,"zone":"ground","a":{"kind":"unit","exhausted":true,"damage":0,"power":3,"hp":4}}` | R-07 set of a known entity (full 15) | 152 |
| 142 | `{"t":"block","id":23,"kind":"play","p":2,"src":7}` | R-09 block 23 (play), every reference kept | 153 |
| 143 | `{"t":"block","id":24,"kind":"trigger","p":2,"src":7,"targets":[13],"parent":23}` | R-09 block 24 (trigger), every reference kept | 154 |
| 144 | `{"t":"block","id":25,"kind":"capture","p":2,"src":7,"targets":[13],"parent":24}` | R-09 block 25 (capture), every reference kept | 155 |
| 145 | `{"t":"set","e":13,"zone":"captured","parent":7,"rel":"captured","a":{"exhausted":null,"damage":null,"power":nu…` | R-07 set of a known entity (full 5) | 156 |
| 146 | `{"t":"set","e":"p2","a":{"handCount":1}}` | R-07 set of a known entity (full p2) | 157 |
| 147 | `{"t":"set","e":"g","a":{"active":1}}` | R-07 set of a known entity (full g) | 158 |
| 148 | `{"t":"step","seq":12,"ms":56300}` | R-10 step | 159 |
| 149 | `{"t":"create","e":19,"zone":"hand","owner":1,"card":"JTL#212","to":"all"}` | R-03 reveal of an unmaterialized entity: fresh known create (full 10) | 160 |
| 150 | `{"t":"set","e":19,"zone":"space","a":{"kind":"unit","exhausted":true,"damage":0,"power":1,"hp":3}}` | R-07 set of a known entity (full 10) | 161 |
| 151 | `{"t":"block","id":26,"kind":"play","p":1,"src":19}` | R-09 block 26 (play), every reference kept | 162 |
| 152 | `{"t":"set","e":"p1","a":{"handCount":3}}` | R-07 set of a known entity (full p1) | 163 |
| 153 | `{"t":"set","e":"g","a":{"active":2}}` | R-07 set of a known entity (full g) | 164 |
| 154 | `{"t":"step","seq":13,"ms":60100}` | R-10 step | 165 |
| 155 | `{"t":"block","id":27,"kind":"pass","p":2}` | R-09 block 27 (pass), every reference kept | 166 |
| 156 | `{"t":"set","e":"g","a":{"active":1}}` | R-07 set of a known entity (full g) | 167 |
| 157 | `{"t":"step","seq":14,"ms":61900}` | R-10 step | 168 |
| 158 | `{"t":"block","id":28,"kind":"deploy","p":1,"src":2,"targets":[19]}` | R-09 block 28 (deploy), every reference kept | 169 |
| 159 | `{"t":"set","e":2,"zone":"space","parent":19,"rel":"pilot","a":{"exhausted":null,"deployed":true,"epicActionUse…` | R-07 set of a known entity (full 2) | 170 |
| 160 | `{"t":"set","e":19,"a":{"power":4,"hp":7,"keywords":["grit"],"leaderUnit":true}}` | R-07 set of a known entity (full 10) | 171 |
| 161 | `{"t":"set","e":"g","a":{"active":2}}` | R-07 set of a known entity (full g) | 172 |
| 162 | `{"t":"step","seq":15,"ms":68800}` | R-10 step | 173 |
| 163 | `{"t":"block","id":29,"kind":"pass","p":2}` | R-09 block 29 (pass), every reference kept | 174 |
| 164 | `{"t":"set","e":"g","a":{"active":1}}` | R-07 set of a known entity (full g) | 175 |
| 165 | `{"t":"step","seq":16,"ms":70300}` | R-10 step | 176 |
| 166 | `{"t":"create","e":20,"zone":"hand","owner":1,"card":"JTL#126","to":"all"}` | R-03 reveal of an unmaterialized entity: fresh known create (full 11) | 177 |
| 167 | `{"t":"set","e":20,"zone":"discard","a":{"kind":"event"}}` | R-07 set of a known entity (full 11) | 178 |
| 168 | `{"t":"block","id":30,"kind":"play","p":1,"src":20,"targets":[2]}` | R-09 block 30 (play), every reference kept | 179 |
| 169 | `{"t":"set","e":2,"zone":"ground","parent":null,"rel":null,"a":{"exhausted":true,"damage":0,"power":4,"hp":6}}` | R-07 set of a known entity (full 2) | 180 |
| 170 | `{"t":"set","e":19,"a":{"power":1,"hp":3,"keywords":null,"leaderUnit":null}}` | R-07 set of a known entity (full 10) | 181 |
| 171 | `{"t":"block","id":31,"kind":"draw","p":1,"src":20,"amount":1,"parent":30}` | R-09 block 31 (draw); targets element dropped (full 22 is unmaterialized); targets removed: no element left | 183 |
| 172 | `{"t":"set","e":"p1","a":{"deckCount":19}}` | R-07 set of a known entity (full p1) | 184 |
| 173 | `{"t":"set","e":"g","a":{"active":2}}` | R-07 set of a known entity (full g) | 185 |
| 174 | `{"t":"step","seq":17,"ms":77600}` | R-10 step | 186 |
| 175 | `{"t":"block","id":32,"kind":"pass","p":2}` | R-09 block 32 (pass), every reference kept | 187 |
| 176 | `{"t":"set","e":"g","a":{"active":1}}` | R-07 set of a known entity (full g) | 188 |
| 177 | `{"t":"step","seq":18,"ms":79000}` | R-10 step | 189 |
| 178 | `{"t":"create","e":21,"zone":"hand","owner":1,"card":"HMW#102","to":"all"}` | R-03 reveal of an unmaterialized entity: fresh known create (full 12) | 190 |
| 179 | `{"t":"set","e":21,"zone":"discard","a":{"kind":"event"}}` | R-07 set of a known entity (full 12) | 191 |
| 180 | `{"t":"block","id":33,"kind":"play","p":1,"src":21,"targets":[7]}` | R-09 block 33 (play), every reference kept | 192 |
| 181 | `{"t":"block","id":34,"kind":"defeat","p":1,"src":21,"targets":[7],"parent":33}` | R-09 block 34 (defeat), every reference kept | 193 |
| 182 | `{"t":"block","id":35,"kind":"rescue","p":1,"targets":[13],"parent":33}` | R-09 block 35 (rescue), every reference kept | 194 |
| 183 | `{"t":"set","e":13,"zone":"ground","parent":null,"rel":null,"a":{"exhausted":true,"damage":0,"power":3,"hp":3}}` | R-07 set of a known entity (full 5) | 195 |
| 184 | `{"t":"set","e":7,"zone":"discard","a":{"exhausted":null,"damage":null,"power":null,"hp":null}}` | R-07 set of a known entity (full 15) | 196 |
| 185 | `{"t":"set","e":"p1","a":{"handCount":2}}` | R-07 set of a known entity (full p1) | 197 |
| 186 | `{"t":"set","e":"g","a":{"active":2}}` | R-07 set of a known entity (full g) | 198 |
| 187 | `{"t":"step","seq":19,"ms":86400}` | R-10 step | 199 |
| 188 | `{"t":"block","id":36,"kind":"ability","p":2,"src":4}` | R-09 block 36 (ability), every reference kept | 200 |
| 189 | `{"t":"set","e":4,"a":{"exhausted":true}}` | R-07 set of a known entity (full 4) | 201 |
| 190 | `{"t":"block","id":37,"kind":"return","p":2,"src":4,"targets":[11],"amount":1,"parent":36}` | R-09 block 37 (return), every reference kept | 202 |
| 191 | `{"t":"set","e":11,"zone":"hand","a":{"exhausted":null}}` | R-07 set of a known entity (full 19) | 203 |
| 192 | `{"t":"create","e":22,"zone":"resource","owner":2,"card":"SOR#066","to":[2],"a":{"exhausted":true}}` | R-01 create, audience [2] holds viewer (full 23) | 204 |
| 193 | `{"t":"block","id":38,"kind":"resource","p":2,"src":4,"targets":[22],"amount":1,"parent":36}` | R-09 block 38 (resource), every reference kept | 205 |
| 194 | `{"t":"set","e":"p2","a":{"deckCount":23,"handCount":2}}` | R-07 set of a known entity (full p2) | 206 |
| 195 | `{"t":"set","e":"g","a":{"active":1}}` | R-07 set of a known entity (full g) | 207 |
| 196 | `{"t":"step","seq":20,"ms":93100}` | R-10 step | 208 |

## `full` records that emit nothing

- `full` line 61: R-02 nothing: full 5 unmaterialized
- `full` line 62: R-02 nothing: full 6 unmaterialized
- `full` line 63: R-02 nothing: full 7 unmaterialized
- `full` line 64: R-02 nothing: full 8 unmaterialized
- `full` line 65: R-02 nothing: full 9 unmaterialized
- `full` line 66: R-02 nothing: full 10 unmaterialized
- `full` line 67: R-02 nothing: full 11 unmaterialized
- `full` line 68: R-02 nothing: full 12 unmaterialized
- `full` line 182: R-02 nothing: full 22 unmaterialized
