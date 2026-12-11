# 6. Action Timing and Clarifications — Combat

> Source: Star Wars Unlimited Comprehensive Rules v9.0 (10/9/26)
> See also: 05-keywords.md for Sentinel, Saboteur, Overwhelm, Grit, etc.

---

## 6.1 General Notes on Actions

- 6.1.1 For each action type (Play a Card, Attack With a Unit, Use an Action Ability), perform each step in order and as completely as possible.
- Note: Subheadings in this section begin with 0 for clarity when referring to steps.

---

## 6.2 Play a Card

### 6.2.0 General

- a. Follow these steps when taking the Play a Card action, or when resolving any ability that lets a player play a card. See 1.15.
- b. Player must have a card in hand or be resolving an ability that allows playing from another zone. Must be able to pay resources equal to the cost, unless otherwise specified.
- c. A player may play a card whose ability has no effect, as long as paying for and playing it changes the game state (e.g., the card changes zone).
- d. Each time a card is played, it enters play as a new copy of that card. See 8.5.
- e. When an action, event or triggered ability lets a player play a card: unless it says otherwise, the card must come from hand and all costs must be paid. Abilities that trigger while playing/resolving that card resolve only after the current ability finishes. Playing a card due to an ability is not an additional action.
- f. **Five steps**: Declare intent → Check restrictions → Determine cost(s) → Pay cost(s) → Put card into play/discard. Afterwards, resolve "When Played" abilities on the card and other abilities triggered while playing/resolving it, including Ambush and Shielded. See 7.6.

### 6.2.1 Declare Intent
The player shows the card they intend to play so all other players can view it. Abilities active "while playing" a card become active, including abilities granted to the played card by a modified "Play a Card" action.
- a. If the card can be played as multiple types, declare which. If a modified Play a Card action specifies the type, the intent must match. *(A Piloting card played via "play a unit" must be played as a unit, not an upgrade.)*
- b. If a modified "Play a Card" action grants an ability conditional on a later step, the ability is granted immediately once the condition is satisfied.

### 6.2.2 Check Restrictions
Determine if any abilities, effects, or play restrictions would prevent the card from being played. If so, the card cannot be played.
- a. "Can't play" abilities are play restrictions. *(Regional Governor.)*
- b. "Attach to" text is a play restriction for upgrades. If no units are in play, no upgrades can be played; if no eligible unit is in play, the upgrade can't be played.
- c. An event can be played even if some or none of its abilities would change the game state.
- d. If the declared card can't be played: on the Play a Card action, choose a different eligible card or take a different action; on a modified Play a Card action from an ability, choose a different eligible card or end the action without playing a card.

### 6.2.3 Determine Cost(s)
Start with printed cost. Apply any modifiers that increase cost (including aspect penalty) before decreases (including Exploit). Result = modified cost.
- a. See 8.15 (Modifiers).
- b. Cost can't be modified below 0.
- c. Also determine any additional costs at this step.
- d. "For free" overrides all resource costs including aspect penalty; additional non-resource costs still apply.
- e. Cost modifiers may be applied in any order the player chooses, as long as increases are applied before decreases. This includes constant modifiers and others like Exploit.

### 6.2.4 Pay Cost(s)
Exhaust resources equal to modified cost. Pay additional costs if any.
- a. If any cost (resource or additional) can't be paid, cease without paying anything. Return game state to before step 1.
- b. Cannot pay resources in excess of modified cost.
- c. If a replacement effect replaces a cost, the cost is considered paid as long as the other effect is resolved.
- d. Costs may be paid in any order.

### 6.2.5 Put Card Into Play / Discard
- a. **Unit**: Put into play in its designated arena (ground or space), exhausted.
- b. **Upgrade**: Put into play attached to an eligible unit. If there is no eligible unit, it doesn't enter play and is placed in the discard pile.
- c. **Event**: Place in owner's discard pile, then resolve its ability as completely as possible.
- d. The card is "played" as soon as it enters play or, for events, the discard pile.
- e. If a unit played by a modified action is given a token upgrade, it enters play and is given the upgrade simultaneously.

---

## 6.3 Attack With a Unit

### 6.3.0 General

- a. Follow these steps when taking the Attack With a Unit action, or when resolving an ability that allows attacking. See 1.15.
- b. Only one unit may attack at a time. Only ready units may attack unless otherwise specified. A player may only attack with units they control and only attack enemy units or enemy bases, even if the attack comes from an ability. If an ability triggers multiple attacks, resolve them sequentially.
- c. **"Combat damage"**: damage dealt during the "End attack" step when units deal damage equal to their power to each other or to bases. Damage outside this step is not combat damage. Damage from triggered abilities is not combat damage.
- d. When an ability allows attacking, the player must make an attack if possible. Attacking due to an ability is not an additional action.
- e. **Five steps**: Declare intent → Check restrictions → Begin attack → Calculate combat damage → End attack. Afterwards, resolve "When Attack Ends" abilities on the attacker and other abilities triggered while attacking, excluding those already resolved in the "On Attack" step. See 7.6.

### 6.3.1 Declare Intent
The player initiating the attack chooses a unit they control (the **attacker**) and an enemy unit or an opponent's base for it to attack. Abilities granted to the chosen cards by a modified "Attack With a Unit" action are active.
- a. The initiating player becomes the "attacking player." The opponent who controls the enemy unit or base being attacked becomes the "defending player" for this attack.
- b. If attacking a unit: that unit is the "defending unit," and the attacker is "attacking a unit" for the attack. If attacking a base: there is no "defending unit," and the attacker is "attacking a base."

### 6.3.2 Check Restrictions
Determine if the chosen attacker and target are valid and no abilities, effects or restrictions prevent the attack. If any do, the attack can't be made.
- a. The attacker must be ready and in the same arena as the defending unit (if attacking a unit). Abilities or modified Attack With a Unit actions may override.
- b. **Sentinel**: If the defending player has one or more units with Sentinel in the attacker's arena, one of those must be the defending unit — unless the attacker has **Saboteur**, which lets it ignore Sentinel.
- c. If the attack declaration is invalid, return the game state to before the attack was declared.

### 6.3.3 Begin Attack
**Exhaust the attacker.** "While attacking" and "while defending" abilities become active, including Raid.

Then, trigger all "On Attack" abilities on the attacker, all "On Defense" abilities on the defending unit/base, and any other abilities that trigger in this step, including Restore and Saboteur. See 7.6.

- a. "While attacking/defending" abilities with further conditions are only active while all conditions are true.
- b. All waiting abilities resolve before proceeding to the next step.
- c. If the attacker or defending unit is defeated or removed from play during this step, still proceed with the other steps.

### 6.3.4 Calculate Combat Damage
Determine how much damage will be dealt by and to the attacker and the defending unit or base.
- a. If attacking a base: attacker deals damage equal to its current power to the base. If attacking a unit: both units simultaneously deal damage equal to their current power to each other.
- b. If the attacker is no longer in play: no combat damage is dealt. Proceed directly to the next step.
- c. If the defending unit is no longer in play: no combat damage is dealt unless the attacker has **Overwhelm**.
- d. **Overwhelm**: If attacking a unit, the attacker deals enough damage to defeat the defending unit, and all excess damage to the defending player's base. If the defending unit wouldn't be defeated (e.g., by an ability or a Shield token), there is no excess damage and no base damage.

### 6.3.5 End Attack
Attacking and defending units deal combat damage. "When Attack Ends" abilities trigger. Abilities active during the attack expire.
- a. If a unit has no remaining HP after combat damage, it is defeated immediately.
- b. If the attacker is defeated by combat damage, its "When Attack Ends" abilities still trigger.
- c. If an ability lets a unit deal combat damage before another unit, the second unit must survive the dealt damage before dealing back. If the second unit has **Grit**, it receives bonus power from damage just dealt to it. If multiple abilities let a unit deal combat damage before or after another unit, its controller decides which to use.
- d. **Overwhelm** (as 6.3.4d): excess damage goes to the defending player's base; none if the defending unit wouldn't be defeated.
- e. After all combat damage is dealt, resolve "When Defeated" abilities and other triggered abilities, including "When Attack Ends" abilities. Abilities that were active for the attack are no longer active while resolving these. See 7.6.

---

## 6.4 Use an Action Ability

### 6.4.0 General

- a. Follow these steps when taking the Use an Action Ability action, or when an ability allows using an action ability. See 1.15.
- b. Action abilities begin with bold "Action" or "Epic Action" followed by a cost in brackets, a colon, and an effect.
- c. To use an action ability, the player must be able to pay its cost (if any) and change the game state through the cost and/or the effect.
- d. A player may use an action ability whose effect doesn't change the game state, as long as paying the cost or resolving it does.
- e. May use even if the ability references a unit type that's not in play, as long as the cost or effect changes the game state.
- f. May use a conditional action ability even if the condition is false, as long as the cost or effect changes the game state. *(Iden Versio, Inferno Squad Commander: may exhaust to use it even if no enemy unit was defeated.)*
- g. An Epic Action can only be used once per game. It may be used even if its effect doesn't change the game state, since marking it "used" does.
- h. **Five steps**: Declare intent → Check restrictions → Determine cost(s) → Pay cost(s) → Resolve. Afterwards, resolve abilities triggered while using it. See 7.6.

### 6.4.1 Declare Intent
Indicate the ability to resolve.

### 6.4.2 Check Restrictions
Determine if any abilities or restrictions would prevent it.
- a. The key restriction: paying the cost AND/OR resolving the effect must change the game state. If neither would, the active player can't use it and must take a different action. See 1.16.

### 6.4.3 Determine Cost(s)
Determine the cost in brackets following "Action."
- a. Found in brackets after "Action."
- b. If the cost uses the exhaust icon, the card must exhaust to use the ability. If not, the card may be ready or exhausted.
- c. Costs with multiple parts are separated by commas; all must be paid. *(Luke Skywalker, Faithful Friend: pay 1 resource and exhaust Luke.)*

### 6.4.4 Pay Cost(s)
Pay the determined cost. Skip if no cost.
- a. If any part can't be paid, cease without paying anything. Choose a different action.
- b. Cannot pay resources in excess of the determined cost.
- c. Replacement effects that replace a cost are still considered paid as long as the other effect is resolved.

### 6.4.5 Resolve the Ability
Resolve as much as possible; ignore what can't resolve.
- a. If the ability causes an attack, resolve abilities triggered during the attack at the appropriate timing points. See 6.3.
- b. If the effect doesn't change the game state, it still counts as the player's action as long as the cost changed the game state.
