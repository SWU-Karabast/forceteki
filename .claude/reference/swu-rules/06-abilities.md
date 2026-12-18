# 7. Abilities and Effects

> Source: Star Wars Unlimited Comprehensive Rules v9.0 (10/9/26)
> See also: 05-keywords.md for Keyword Abilities (7.5)

---

## 7.1 General

- 7.1.1 An ability is specialized game text indicating how a card affects the game. If a card has printed abilities, they're in the text box. An upgrade can give a unit an ability via "gains" text — treat the unit as having the ability in its text box while the upgrade is attached. Unless otherwise specified, a player controls the abilities on cards they play and control.
- 7.1.2 Five ability types: action, constant, event, keyword, triggered.
- 7.1.3 An **effect** is a non-cost part of an ability that has the potential to change the game state. Some effects resolve separately from the ability that created them, or replace its standard resolution.
- 7.1.4 If an ability that affects both players can be resolved simultaneously, resolve it that way. Otherwise, the player who controls the card with the ability chooses the order in which each player is affected. *(Grand Admiral Thrawn looks at the top card of each player's deck: his controller chooses the order.)* (Multiplayer: 11.4.3.)
  - a. If the ability involves a choice about hidden information (e.g., each player discards a card from hand), each player chooses independently, then all resolve simultaneously. If it involves a choice about open information (e.g., each player defeats a friendly unit), the choices are made sequentially, then resolved simultaneously.
- 7.1.5 Resolve the effects of an ability in the order they are written. If the ability lets a player choose options, those may be resolved in any order.
- 7.1.6 **Abilities that Modify Actions**: Some abilities instruct the player to take an action ("Play a card," "Attack with a unit," or "Use an Action Ability") with additional effects — this is a "modified action." It is resolved as though the player took the corresponding action, with modifiers applied at the appropriate step. The player must perform the action if possible (unless it involves hidden information, as with "Play a card from your hand").
  - b. Modified "Play a Card" may include restrictions on card type, cost adjustments, playing from non-hand zones, or other effects. Abilities triggered during or by it resolve after the current ability finishes.
  - c. Modified "Attack With a Unit" may include attack restrictions, temporary modifiers/keywords, or other effects. Abilities triggered during the attack resolve at the attack's timing windows.
  - d. Modified "Use an Action Ability" may include restrictions on how the ability is used or other effects. Abilities triggered during or by it resolve after the current ability finishes.
  - e. Abilities triggered during or as a result of a modified action are nested abilities. See 7.6.
- 7.1.7 If an ability instructs a player to take multiple actions (e.g., "Play three cards"), perform them sequentially. Nested abilities must be resolved before proceeding to the next action.
- 7.1.8 If a card gains another card's abilities, they resolve as though printed on the card that gained them; self-references like "this unit" mean the card that gained them.

---

## 7.2 Action Abilities

- 7.2.1 Indicated by the bolded word **"Action."** Most have a cost in brackets. Using an action ability is one type of action a player can take. See 6.4.
- 7.2.2 A player must pay the full cost to resolve the ability's effect.
- 7.2.3 As long as the cost changes the game state, a player can use an action ability even if its effect wouldn't change the game state; it still counts as their action.
- 7.2.4 **Epic Action**: A type of action ability that can only be used **once per game.** After use, place an epic action counter on it. An Epic Action may be used even if the effect wouldn't change the game state, because changing the ability to "used" changes game state. An Epic Action remains used even if the card leaves and re-enters play.
- 7.2.5 Some non-Epic action abilities may only be used a certain number of times per round, phase, or game. A player may use a use-restricted ability even if the effect wouldn't change the game state, because changing the "used" status changes game state.

---

## 7.3 Constant Abilities

- 7.3.1 A constant ability is **always in effect** while the card it's on is in play. No special formatting — just the text.
- 7.3.2 A constant ability immediately comes into effect when the card enters play and remains in effect while in play.
- 7.3.3 Some constant abilities continuously check a condition (usually containing "while"). The ability's effect only applies while all conditions are true.
  - *Example: Vigilant Honor Guards — "While this unit is undamaged, it gains Sentinel."*
  - a. If two conditional constant abilities only satisfy each other's conditions, neither is considered met. *(Two units that each gain Saboteur "while another friendly unit has Saboteur": neither has it.)*
- 7.3.4 Constant abilities remain in effect even if the card is exhausted.

---

## 7.4 Event Abilities

- 7.4.1 An event ability is in the text box of an event and resolves when the event is played.
- 7.4.2 When an event is played, it's placed in its owner's discard pile before its ability resolves. Events move directly from hand to discard pile (a player may place the event in front of them while resolving, but it's in the discard pile for rules purposes).
- 7.4.3 Events that affect cards in a discard pile can affect themselves.
- 7.4.4 Resolve as much of an event ability as possible; ignore anything that can't resolve. A player may pay the cost of an event even if none of the ability would change the game state.
- 7.4.5 An event is both "played" and "resolved" during the action it's played, even if the event ability creates a lasting or delayed effect resolved later.

---

## 7.6 Triggered Abilities

- 7.6.1 Triggered abilities have **bold triggering condition text** starting with "When" or "On," followed by a colon and an effect. Examples: "When Played," "When Defeated," "On Attack."
- 7.6.2 If a triggered ability has forward slashes ('/') separating multiple triggering conditions, the ability triggers for each condition and counts as each type (e.g., both a "When Played" and a "When Defeated" ability).
- 7.6.3 For a triggered ability to resolve, the card must be in play when the triggering condition occurs, unless the ability specifies triggering from an out-of-play zone. The triggered ability must still resolve even if the card leaves play before the ability resolves. *("When Defeated" resolves with the card in the discard pile.)*
  - a. If a card's ability triggers from a hidden zone, the card must be shown to all opponents when it triggers to confirm the trigger exists. This is not "revealing."
- 7.6.4 Triggered abilities on a unit trigger even if that unit is defeated by the same action that triggered the ability (they resolve after the action finishes). Abilities that trigger when other units are defeated still trigger if their unit is defeated simultaneously with those units.
- 7.6.5 A triggered ability is considered to resolve during the same turn or game step it was triggered.
- 7.6.6 Resolving a triggered ability is NOT the same as taking an action. A player can resolve triggered abilities outside of their turn.
- 7.6.7 A triggered ability **must** resolve once triggered unless it uses "you may." Must resolve at the next available opportunity.
- 7.6.8 If an ability triggers during or as a result of a non-attack action, resolve it at the next available opportunity after the action fully completes. If it triggers during an attack, resolve it at the appropriate timing point within that attack. Resolving a triggered ability never interrupts an action or ability that is currently resolving (except at the attack's timing points, or where the resolving ability uses "after").
  - a. If an ability instructs a player to perform a modified action, resolve that action and any nested triggers before resolving any part of that ability that specifies it occurs "after" completing that action. *(Barrel Roll: attack, resolve all its triggers, then may exhaust a space unit.)*
- 7.6.9 If a player must resolve multiple triggered abilities on cards they control at the same time, that player chooses the order.
- 7.6.10 If both players must resolve triggered abilities on cards they control at the same time, the active player chooses one player at a time to resolve abilities. When chosen, that player resolves all their triggered abilities in the order of their choice, then the other player does the same. The active player chooses only which player goes first, not the order within the other player's abilities. (Worded for two players.)
- 7.6.11 After resolving triggered ability "A," any new abilities triggered while resolving it are **nested abilities** and must be resolved before any other abilities triggered at the same time as "A."
- 7.6.12 Any abilities triggered while resolving a nested ability are likewise nested. Each new layer must be fully resolved before returning to an earlier layer. *(Greedo's When Defeated defeats Admiral Motti; Motti's ability resolves before Vanguard Infantry's from the earlier layer.)*

### 7.6.13 When Played

- a. Triggers when the card is played. Resolves after costs are paid and the card is put into play.
- b. "When Played" abilities, Ambush, and Shielded all resolve in the same timing window, in the order the card's controller chooses.
- c. Any triggered ability whose condition begins with "When played" is a "When Played" ability (e.g., "When played using Smuggle"). Keywords that resolve like "When Played" abilities are NOT "When Played" abilities.
- d. If a "When Played" ability is used by another ability, "this unit/upgrade" refers to the card the ability is on.

### 7.6.14 When Defeated

- a. Triggers when the card is defeated. Resolves after the card is removed from play and placed in its owner's discard pile (non-token) or set aside (token).
- b. A card's "When Defeated" ability is resolved by the player who controlled it when it was defeated.
- c. Any ability whose condition begins with "When defeated" is a "When Defeated" ability. Keywords that resolve like "When Defeated" abilities are NOT "When Defeated" abilities.
- d. If a "When Defeated" ability is used by another ability, "this unit/upgrade" refers to the card the ability is on. If that unit was defeated in the current action, use Last Known Information. If it was defeated before the current action, use printed attributes, and conditions about how it was defeated are false.

### 7.6.15 On Attack / On Defense

- a. "On Attack" abilities resolve when the unit attacks, before it deals combat damage. "On Defense" abilities resolve when the unit is attacked, before it deals combat damage. The attacker's "On Attack" and the defending unit's "On Defense" abilities trigger at the same time.
- b. Damage from "On Attack" or "On Defense" abilities is NOT combat damage.
- c. "On Attack," "On Defense," "When a unit attacks," and "When a unit is attacked" abilities all resolve in the same timing window.

### 7.6.16 When Attack Ends

- a. Triggers when combat damage is dealt at the final step of an attack.
- b. "When Attack Ends" abilities and "When Defeated" abilities of units defeated by combat damage resolve in the same timing window.
- c. "When Attack Ends" abilities still trigger if the unit they're on is defeated by combat damage.
- d. The attack has already ended when they resolve: "while attacking" and "while defending" abilities are no longer active.
- e. By default, conditions in "When Attack Ends" abilities refer to the attack which caused the trigger.

### 7.6.17 Out-of-Normal-Conditions Use

If a player is instructed to use a triggered ability outside its normal trigger (e.g., using a "When Defeated" ability while the unit is still in play), resolve as much as possible and ignore irrelevant parts. If instructed to use several this way, resolve them in any order; nested abilities resolve before proceeding to the next.

---

## 7.7 Effects

- 7.7.1 An effect is a non-cost part of an ability that has the potential to change the game state.
- 7.7.2 Three effect types requiring additional rules: **lasting effects, delayed effects, and replacement effects.**

### 7.7.3 Lasting Effects

- a. A lasting effect is a part of an ability that affects the game for a specified duration. Usually includes "for this phase" or "for this attack."
  - *Examples: "It gets +3/+0 for this attack" (Surprise Strike); "Bases can't be healed for this phase" (Wolffe)*
- b. A lasting effect persists beyond the resolution of the ability that created it, even if the card left play.
- c. Multiple lasting effects can apply simultaneously. A new lasting effect that conflicts with an existing lasting effect or constant ability takes precedence. *(Gladiator Star Destroyer gives Sentinel; a later SpecForce Soldier removes it.)*
- d. By default, a lasting effect only applies to cards in play when it was created; to affect cards in out-of-play zones it must say so. *(Rallying Cry: units entering play later don't get Raid 2.)*
- e. Lasting effects expire immediately at the end of their specified duration. All effects that expire at the same timing window do so simultaneously.

### 7.7.4 Delayed Effects

- a. A delayed effect is created when an ability indicates a future timing point or condition and an effect at that time.
  - *Examples: "At the start of the regroup phase, draw 1 card"; "The next card you play this phase costs 1 less"*
- b. Delayed effects resolve automatically and immediately after their specified timing point/condition occurs, before any other abilities triggered by that timing.
- c. Once created, a delayed effect resolves at its specified point/condition, even if the ability's card left play.
- d. A resolving delayed effect is not treated as a new triggered ability, even if a triggered ability created it.
- e. If multiple delayed effects must resolve at the same time, the player who controls the cards that created them chooses the order. If both players have delayed effects at the same time, the active player chooses one player at a time; that player resolves all their delayed effects in their chosen order, then the other player does the same. (Worded for two players.)
- f. Some abilities create a delayed effect that defines when the ability expires; it resolves immediately when that point or condition occurs. If the only possible expiration point has already occurred when the ability would create the effect, the ability does not resolve. *(Change of Heart: owner retakes control at the start of the regroup phase. DJ, Blatant Thief: if DJ has already left play, no resource is taken.)*

### 7.7.5 Replacement Effects (Instead, Would)

- a. A replacement effect replaces part or all of the standard resolution of a triggering condition, ability, or action step with an alternate resolution.
- b. Indicated by the words **"instead"** or **"would."**
  - *Luke Skywalker, Jedi Knight — normally gives −3/−3 for the phase; if a friendly unit was defeated this phase, gives −6/−6 instead.*
  - *Shield token — normally damage is dealt; instead, prevent the damage and defeat the Shield.*
- c. A replacement effect must be resolved immediately when its condition is met, unless it uses "you may." If the player cannot perform the replacement, they must resolve the original effect.
- d. If a replacement effect replaces ALL of the standard resolution, the standard resolution doesn't resolve and abilities can trigger only off the replacement. If it replaces PART, the replacement and the unreplaced standard resolution occur simultaneously.
- e. If multiple replacement effects are prompted by the same condition, the player who controls the affected game object chooses the order until the condition no longer applies. Once an effect has been replaced, other pending effects can't replace it. *(Bamboozle played via Smuggle: its own cost replacement can't apply again.)*
- f. A replacement effect cannot replace itself or replace the same initial condition multiple times. *(Ty Yorrick + Open Fire: 5 damage, not unlimited.)*
- g. A replacement effect always affects already chosen game objects, unless specified otherwise. *(Moff Jerjerrod doubling a Shield token: both go to the originally chosen unit.)*
