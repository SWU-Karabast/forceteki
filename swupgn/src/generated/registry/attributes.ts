// GENERATED from schema/ and registry/ — do not edit

export const attributes = [
    {
        "name": "round",
        "type": "count",
        "class": "public",
        "on": [
            "game"
        ],
        "meaning": "The current round number. Setup belongs to round 1, so it is 1 from the start of a file.",
        "cr": "5.1"
    },
    {
        "name": "phase",
        "type": "string",
        "class": "public",
        "on": [
            "game"
        ],
        "meaning": "setup, action or regroup.",
        "cr": "5.1"
    },
    {
        "name": "active",
        "type": "seat|null",
        "class": "public",
        "on": [
            "game"
        ],
        "meaning": "Whose turn it is in the action phase; null otherwise.",
        "cr": "5.3"
    },
    {
        "name": "initiative",
        "type": "seat",
        "class": "public",
        "on": [
            "game"
        ],
        "meaning": "Who holds the initiative counter.",
        "cr": "1.16.1, 5.4.1.b"
    },
    {
        "name": "initiativeTaken",
        "type": "bool",
        "class": "public",
        "on": [
            "game"
        ],
        "meaning": "Whether initiative was taken this round.",
        "cr": "1.16.1"
    },
    {
        "name": "result",
        "type": "string",
        "class": "public",
        "on": [
            "game"
        ],
        "meaning": "p1, p2 or draw, once the game is over.",
        "cr": "5.6"
    },
    {
        "name": "lastPass",
        "type": "seat|null",
        "class": "public",
        "on": [
            "game"
        ],
        "meaning": "The seat whose pass was the last action of this action phase, when no other action has followed it; null otherwise. A pass that follows it, or the initiative taken after it, ends the phase.",
        "cr": "1.15.5, 1.15.6"
    },
    {
        "name": "attacker",
        "type": "ref",
        "class": "public",
        "on": [
            "game"
        ],
        "meaning": "The unit that is attacking, while an attack is being resolved at a step; absent otherwise.",
        "cr": "6.3"
    },
    {
        "name": "defender",
        "type": "ref",
        "class": "public",
        "on": [
            "game"
        ],
        "meaning": "The unit or base being attacked, while an attack is being resolved at a step; absent otherwise.",
        "cr": "6.3"
    },
    {
        "name": "plan",
        "type": "seat|null",
        "class": "public",
        "on": [
            "game"
        ],
        "meaning": "The seat that took the plan counter this round, in a format that has one; null while it is available.",
        "cr": "12.5"
    },
    {
        "name": "blast",
        "type": "seat|null",
        "class": "public",
        "on": [
            "game"
        ],
        "meaning": "The seat that took the blast counter this round, in a format that has one; null while it is available.",
        "cr": "12.5"
    },
    {
        "name": "deckCount",
        "type": "count",
        "class": "public",
        "on": [
            "seat"
        ],
        "meaning": "Cards in the deck.",
        "cr": "4.6"
    },
    {
        "name": "handCount",
        "type": "count",
        "class": "public",
        "on": [
            "seat"
        ],
        "meaning": "Cards in hand, known or not.",
        "cr": "4.7"
    },
    {
        "name": "credits",
        "type": "count",
        "class": "public",
        "on": [
            "seat"
        ],
        "meaning": "Credit tokens.",
        "cr": "7.5.x (Credits)"
    },
    {
        "name": "force",
        "type": "bool",
        "class": "public",
        "on": [
            "seat"
        ],
        "meaning": "Whether the seat has the Force.",
        "cr": "8.x (the Force)"
    },
    {
        "name": "deckOrder",
        "type": "string[]",
        "class": "full",
        "on": [
            "seat"
        ],
        "meaning": "The seat's deck as card ids, top card first, current at every step. Only in a full file.",
        "cr": "4.6"
    },
    {
        "name": "kind",
        "type": "string",
        "class": "identity",
        "on": [
            "card"
        ],
        "meaning": "unit, upgrade, event, leader, base or token; effect on effect entities.",
        "cr": "3"
    },
    {
        "name": "pos",
        "type": "count",
        "class": "public",
        "on": [
            "card"
        ],
        "meaning": "The entity's place among the entities that share its zone, its seat and its parent: 0 is the first, and n such entities hold the places 0 to n-1. In a row (an arena, the resource row, a hand, the cards under one parent) the first is the one the platform shows first. In a pile (the discard pile, deck cards being looked at) 0 is the bottom card. Shown only where the viewer can see into the zone.",
        "faceDown": true
    },
    {
        "name": "exhausted",
        "type": "bool",
        "class": "public",
        "on": [
            "unit",
            "leader",
            "resource"
        ],
        "meaning": "Exhausted (true) or ready (false). Upgrades are neither ready nor exhausted, so a card attached as an upgrade or a pilot never carries it.",
        "cr": "1.5.4",
        "faceDown": true
    },
    {
        "name": "damage",
        "type": "count",
        "class": "public",
        "on": [
            "unit",
            "base"
        ],
        "meaning": "Damage on it.",
        "cr": "1.9"
    },
    {
        "name": "power",
        "type": "int",
        "class": "public",
        "on": [
            "unit",
            "upgrade"
        ],
        "meaning": "On a unit: current power, after every effect, never below 0. On an upgrade: the power it gives its host (it may be negative), not a total.",
        "cr": "3.x"
    },
    {
        "name": "hp",
        "type": "int",
        "class": "public",
        "on": [
            "unit",
            "base",
            "upgrade"
        ],
        "meaning": "On a unit or base: current max HP, after every effect, never below 0 (remaining = hp - damage). On an upgrade: the HP it gives its host (it may be negative), not a total.",
        "cr": "3.x"
    },
    {
        "name": "keywords",
        "type": "string[]",
        "class": "public",
        "on": [
            "card"
        ],
        "meaning": "Current keywords, sorted, each the keyword's name in lower case, stacked as CR 7.5.4 says: a keyword followed by a number once, with the numbers added (raid 2 for Raid 1 given twice); a keyword followed by a cost or by a dash and an ability once per instance, by name alone (smuggle, bounty); any other keyword once, however often it is given (sentinel). A card that is not a unit in play carries only the keywords that work where it is: piloting or exploit on a card in a hand; smuggle, plot or exploit on a resource.",
        "cr": "7.5.4"
    },
    {
        "name": "traits",
        "type": "string[]",
        "class": "public",
        "on": [
            "card"
        ],
        "meaning": "Current traits, sorted, each as printed in lower case with its spaces (bounty hunter).",
        "cr": "1.16.1"
    },
    {
        "name": "aspects",
        "type": "string[]",
        "class": "identity",
        "on": [
            "card"
        ],
        "meaning": "Aspect icons, one entry per icon.",
        "cr": "2.x"
    },
    {
        "name": "cost",
        "type": "int",
        "class": "identity",
        "on": [
            "card"
        ],
        "meaning": "Printed cost (copy effects: copied cost)."
    },
    {
        "name": "name",
        "type": "string",
        "class": "identity",
        "on": [
            "card"
        ],
        "meaning": "The name to show, only when it differs from the CARDS name (copy effects, a leader's other side)."
    },
    {
        "name": "blank",
        "type": "bool",
        "class": "public",
        "on": [
            "card"
        ],
        "meaning": "Has lost all abilities. On whatever card an effect blanks: a unit, a leader, a base, an event.",
        "cr": "8.14.2"
    },
    {
        "name": "leaderUnit",
        "type": "bool",
        "class": "public",
        "on": [
            "unit"
        ],
        "meaning": "An ability made it a leader unit.",
        "cr": "3.4.7"
    },
    {
        "name": "copyOf",
        "type": "string",
        "class": "public",
        "on": [
            "unit"
        ],
        "meaning": "The card id whose printed attributes it now has.",
        "cr": "8.5"
    },
    {
        "name": "deployed",
        "type": "bool",
        "class": "public",
        "on": [
            "leader"
        ],
        "meaning": "The leader's unit side is up, whether it was deployed or flipped there by an ability.",
        "cr": "3.4"
    },
    {
        "name": "onStartingSide",
        "type": "bool",
        "class": "public",
        "on": [
            "leader"
        ],
        "meaning": "Which side of a double-sided leader is up.",
        "cr": "3.4"
    },
    {
        "name": "epicActionUsed",
        "type": "bool",
        "class": "public",
        "on": [
            "leader",
            "base"
        ],
        "meaning": "Epic Action spent.",
        "cr": "1.16.1"
    },
    {
        "name": "defeated",
        "type": "bool",
        "class": "public",
        "on": [
            "base"
        ],
        "meaning": "Defeated (also without damage: the Death Star).",
        "cr": "5.6"
    },
    {
        "name": "abilityUses",
        "type": "object[]",
        "class": "identity",
        "on": [
            "card",
            "effect"
        ],
        "meaning": "One entry per limited ability used at least once: {ability: string, seat, count, per: \"phase\"|\"round\"|\"game\", max}. Its ability is opaque, as an effect's ability is. An ability whose options are each limited has one entry per option. On an effect: the uses of a limited effect (a discount on the next two cards played).",
        "cr": "7.2.5, 1.16.3"
    },
    {
        "name": "src",
        "type": "ref",
        "class": "public",
        "on": [
            "effect"
        ],
        "meaning": "The card (or base) whose ability created it."
    },
    {
        "name": "targets",
        "type": "ref[]",
        "class": "public",
        "on": [
            "effect"
        ],
        "meaning": "The entities it applies to (seats allowed: \"p1\")."
    },
    {
        "name": "duration",
        "type": "string",
        "class": "public",
        "on": [
            "effect"
        ],
        "meaning": "attack, phase, round, whileSourceInPlay, until, delayed or game."
    },
    {
        "name": "untilText",
        "type": "string",
        "class": "public",
        "on": [
            "effect"
        ],
        "meaning": "Words for an until condition."
    },
    {
        "name": "ability",
        "type": "string",
        "class": "public",
        "on": [
            "effect"
        ],
        "meaning": "The writer's id for the ability: opaque, for display only, never branched on. Two writers, or two versions of one writer, may give one ability different ids."
    },
    {
        "name": "text",
        "type": "string",
        "class": "public",
        "on": [
            "effect"
        ],
        "meaning": "What the effect does, in words. Required ([W-31])."
    }
];
