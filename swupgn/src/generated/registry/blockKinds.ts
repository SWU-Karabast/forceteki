// GENERATED from schema/ and registry/ — do not edit

export const blockKinds = [
    {
        "name": "play",
        "meaning": "A card is played. A play with no `via` and no `parent` is the seat's action for the turn; one an ability allowed carries the `via` or the `parent` of that ability. A cost paid some other way (a unit defeated, damage taken, a card exhausted) is its own block with this block as `parent`. An event played from a discard pile is a play like any other.",
        "fields": {
            "p": {
                "use": "required",
                "meaning": "The seat that played it."
            },
            "src": {
                "use": "required",
                "meaning": "The card played."
            },
            "targets": {
                "use": "optional",
                "meaning": "What was chosen while playing it, such as an upgrade's host."
            },
            "amount": {
                "use": "optional",
                "meaning": "The resources paid, after every modifier and penalty: 0 for a card played for free."
            },
            "via": {
                "use": "optional",
                "meaning": "The card whose ability let it be played."
            },
            "how": {
                "use": "optional",
                "values": [
                    "smuggle",
                    "plot",
                    "piloting"
                ],
                "meaning": "The way it was played, when it was not the ordinary one: from the resource row (smuggle), from the resource row when a leader deployed (plot), or as a pilot upgrade (piloting)."
            }
        }
    },
    {
        "name": "deploy",
        "meaning": "A leader is deployed.",
        "fields": {
            "p": {
                "use": "required",
                "meaning": "The seat that deployed it."
            },
            "src": {
                "use": "required",
                "meaning": "The leader."
            },
            "targets": {
                "use": "optional",
                "meaning": "The unit it deploys onto, when it deploys as an upgrade."
            }
        }
    },
    {
        "name": "attack",
        "meaning": "A unit attacks. When the attacker is replaced during the attack, the attack that goes on is a second attack block whose `parent` is the first.",
        "fields": {
            "p": {
                "use": "required",
                "meaning": "The attacking seat."
            },
            "src": {
                "use": "required",
                "meaning": "The attacker."
            },
            "targets": {
                "use": "required",
                "meaning": "The defender: the unit or base attacked."
            },
            "via": {
                "use": "optional",
                "meaning": "The card whose ability made the attack."
            }
        }
    },
    {
        "name": "ability",
        "meaning": "An action ability is used, or an Epic Action other than deploying a leader. One use is one occurrence. Using the Force this way is the ability block; the seat's `force` shows the token spent.",
        "fields": {
            "p": {
                "use": "required",
                "meaning": "The seat that used it."
            },
            "src": {
                "use": "required",
                "meaning": "The card (or base) whose ability it is."
            },
            "targets": {
                "use": "optional",
                "meaning": "What it was used on."
            },
            "via": {
                "use": "optional",
                "meaning": "The card that granted the ability."
            },
            "amount": {
                "use": "optional",
                "meaning": "The resources paid to use it."
            },
            "ability": {
                "use": "optional",
                "meaning": "The writer's id for the ability, the one `abilityUses` and an effect's `ability` carry."
            },
            "text": {
                "use": "optional",
                "shown": "withReferences",
                "meaning": "The name of the ability, as the source card gives it (Epic Action, the keyword, a few words of its text), and nothing else."
            }
        }
    },
    {
        "name": "trigger",
        "meaning": "A triggered ability resolves, keyword triggers (Restore, Ambush, Shielded, Bounty and the like) included. Each resolution is one occurrence. A delayed effect that resolves is a trigger whose `src` is the card that created the effect. A triggered ability a seat may decline, and declines, is a `choice` with `text` No and no trigger.",
        "fields": {
            "p": {
                "use": "required",
                "meaning": "The seat that controls the ability."
            },
            "src": {
                "use": "optional",
                "meaning": "The card (or base) whose ability it is. Absent only when that card is no entity when the block is written ([W-72])."
            },
            "targets": {
                "use": "optional",
                "meaning": "What it was used on."
            },
            "via": {
                "use": "optional",
                "meaning": "The card that granted the ability."
            },
            "ability": {
                "use": "optional",
                "meaning": "The writer's id for the ability, the one `abilityUses` and an effect's `ability` carry."
            },
            "group": {
                "use": "optional",
                "meaning": "Shared by the triggers of one seat that were waiting together, in the order that seat chose."
            },
            "text": {
                "use": "optional",
                "shown": "withReferences",
                "meaning": "The name of the ability: its timing word or keyword (When Played, On Attack, Ambush, Restore), and nothing else."
            }
        }
    },
    {
        "name": "damage",
        "meaning": "Damage is dealt. One occurrence is one amount of damage dealt at once to one or more targets. Damage that is wholly prevented is a block with `amount` 0, and what prevented it (a Shield defeated) is a block with this block as `parent`.",
        "fields": {
            "p": {
                "use": "optional",
                "meaning": "The seat whose card dealt it; absent with src."
            },
            "src": {
                "use": "optional",
                "meaning": "The card that dealt it; absent only when no card did (a draw from an empty deck)."
            },
            "targets": {
                "use": "required",
                "meaning": "What took the damage."
            },
            "amount": {
                "use": "required",
                "meaning": "The damage each target took, after prevention. Damage of different amounts is separate blocks."
            },
            "group": {
                "use": "optional",
                "meaning": "Shared by damage dealt at the same time, such as combat damage."
            },
            "via": {
                "use": "optional",
                "meaning": "A second card responsible for the damage, when an ability of one card deals damage that another is the source of (CR 1.18.2.b)."
            },
            "how": {
                "use": "optional",
                "values": [
                    "combat",
                    "excess",
                    "indirect"
                ],
                "meaning": "combat: dealt by an attacker or a defender in combat. excess: combat damage beyond the defender's HP, dealt to the base (Overwhelm). indirect: indirect damage, which the damaged seat divides; that seat is `by`."
            }
        }
    },
    {
        "name": "heal",
        "meaning": "Damage is healed. A heal that removes no damage is not a heal.",
        "fields": {
            "p": {
                "use": "required",
                "meaning": "The seat whose card healed it."
            },
            "src": {
                "use": "optional",
                "meaning": "The card that healed it. Absent only when that card is no entity when the block is written ([W-72])."
            },
            "targets": {
                "use": "required",
                "meaning": "What was healed."
            },
            "amount": {
                "use": "required",
                "meaning": "The damage removed from each target. Different amounts are separate blocks."
            },
            "group": {
                "use": "optional",
                "meaning": "Shared by healing done at the same time."
            }
        }
    },
    {
        "name": "defeat",
        "meaning": "Entities are defeated. Each event that defeats one or more entities at once is one occurrence.",
        "fields": {
            "p": {
                "use": "optional",
                "meaning": "The seat responsible for the defeat by CR 1.18.1. Absent only when no seat is: a defeat by a rule of the game, or by an effect that ends."
            },
            "src": {
                "use": "optional",
                "meaning": "The card whose damage or ability defeated them."
            },
            "targets": {
                "use": "required",
                "meaning": "What was defeated."
            },
            "group": {
                "use": "optional",
                "meaning": "Shared by defeats at the same time."
            },
            "how": {
                "use": "optional",
                "values": [
                    "damage",
                    "unique",
                    "effect",
                    "cost"
                ],
                "meaning": "damage: its HP was reduced to 0. unique: the uniqueness rule. effect: an ability said to defeat it. cost: it was defeated to pay a cost."
            }
        }
    },
    {
        "name": "capture",
        "meaning": "A card is captured.",
        "fields": {
            "p": {
                "use": "required",
                "meaning": "The seat that controls the captor."
            },
            "src": {
                "use": "required",
                "meaning": "The captor: the unit or base that holds the card."
            },
            "targets": {
                "use": "required",
                "meaning": "The captured cards."
            },
            "via": {
                "use": "optional",
                "meaning": "The card whose ability made the capture."
            }
        }
    },
    {
        "name": "rescue",
        "meaning": "A captured card is rescued.",
        "fields": {
            "p": {
                "use": "required",
                "meaning": "The seat the rescued cards return to."
            },
            "src": {
                "use": "optional",
                "meaning": "The card whose ability rescued them."
            },
            "targets": {
                "use": "required",
                "meaning": "The rescued cards."
            }
        }
    },
    {
        "name": "control",
        "meaning": "Control of cards passes to a seat. Each change of controller is one occurrence, a change back when an effect ends included.",
        "fields": {
            "p": {
                "use": "required",
                "meaning": "The seat that takes control."
            },
            "src": {
                "use": "optional",
                "meaning": "The card whose ability changed it."
            },
            "targets": {
                "use": "required",
                "meaning": "The cards whose controller changed."
            },
            "group": {
                "use": "optional",
                "meaning": "Shared by changes of control at the same time."
            }
        }
    },
    {
        "name": "return",
        "meaning": "Cards are returned to a hand from play, a discard pile or the resource row, by an effect or as a cost. A drawn card is a draw, never also a return.",
        "fields": {
            "p": {
                "use": "required",
                "meaning": "The seat whose hand they return to."
            },
            "src": {
                "use": "optional",
                "meaning": "The card whose ability returned them."
            },
            "targets": {
                "use": "required",
                "meaning": "The returned cards."
            },
            "amount": {
                "use": "required",
                "meaning": "The cards returned."
            },
            "group": {
                "use": "optional",
                "meaning": "Shared by returns at the same time, such as cards returned to both hands."
            },
            "how": {
                "use": "optional",
                "values": [
                    "random"
                ],
                "meaning": "random: the cards were picked at random."
            }
        }
    },
    {
        "name": "exhaust",
        "meaning": "Cards become exhausted because of an ability. Not an occurrence: an attacker exhausted by its attack, a card exhausted to pay for its own ability, resources exhausted to pay a cost, and a card that enters a zone exhausted. An ability that exhausts no card is no exhaust block.",
        "fields": {
            "p": {
                "use": "required",
                "meaning": "The seat whose card exhausted them."
            },
            "src": {
                "use": "optional",
                "meaning": "The card whose ability exhausted them. Absent only when that card is no entity when the block is written ([W-72])."
            },
            "targets": {
                "use": "required",
                "meaning": "The cards that became exhausted."
            }
        }
    },
    {
        "name": "ready",
        "meaning": "Cards become ready because of an ability. The readying of the regroup phase is not an occurrence. An ability that readies no card is no ready block.",
        "fields": {
            "p": {
                "use": "required",
                "meaning": "The seat whose card readied them."
            },
            "src": {
                "use": "optional",
                "meaning": "The card whose ability readied them. Absent only when that card is no entity when the block is written ([W-72])."
            },
            "targets": {
                "use": "required",
                "meaning": "The cards that became ready."
            }
        }
    },
    {
        "name": "token",
        "meaning": "Tokens are created: units, upgrades given to a unit, or any other token that is an entity. A Credit or the Force gained is not a token block: the seat's attribute shows it.",
        "fields": {
            "p": {
                "use": "required",
                "meaning": "The seat that controls the tokens."
            },
            "src": {
                "use": "optional",
                "meaning": "The card whose ability created them."
            },
            "targets": {
                "use": "required",
                "meaning": "The tokens created."
            },
            "amount": {
                "use": "required",
                "meaning": "The tokens created."
            },
            "group": {
                "use": "optional"
            }
        }
    },
    {
        "name": "draw",
        "meaning": "Cards are drawn. Each draw instruction is one occurrence. A draw from an empty deck draws no card and is no draw block.",
        "fields": {
            "p": {
                "use": "required",
                "meaning": "The drawing seat."
            },
            "src": {
                "use": "optional",
                "meaning": "The card whose ability made the draw; absent for the draws of setup and regroup."
            },
            "targets": {
                "use": "required",
                "meaning": "The drawn card entities."
            },
            "amount": {
                "use": "required",
                "meaning": "The cards drawn."
            },
            "group": {
                "use": "optional",
                "meaning": "Shared by draws at the same time, such as both seats' regroup draws."
            }
        }
    },
    {
        "name": "discard",
        "meaning": "Cards are discarded from a hand or a deck, or a captured card is discarded by an effect. A card that reaches a discard pile any other way (an event that was played, a defeated unit or upgrade) is not discarded.",
        "fields": {
            "p": {
                "use": "required",
                "meaning": "The seat whose cards were discarded."
            },
            "src": {
                "use": "optional",
                "meaning": "The card whose ability discarded them."
            },
            "targets": {
                "use": "optional",
                "meaning": "The discarded cards. Absent only when `amount` is 0: a seat told to discard from an empty hand has still discarded (CR 1.14.6)."
            },
            "amount": {
                "use": "required",
                "meaning": "The cards discarded."
            },
            "group": {
                "use": "optional",
                "meaning": "Shared by discards at the same time."
            },
            "how": {
                "use": "optional",
                "values": [
                    "random"
                ],
                "meaning": "random: the cards were picked at random."
            }
        }
    },
    {
        "name": "resource",
        "meaning": "Cards are put into the resource row. The card that replaces a resource played with Smuggle is a resource block too. A seat that resources nothing in the regroup phase has no block.",
        "fields": {
            "p": {
                "use": "required",
                "meaning": "The seat whose resources they become."
            },
            "src": {
                "use": "optional",
                "meaning": "The card whose ability resourced them; absent for the resources of setup and regroup."
            },
            "targets": {
                "use": "required",
                "meaning": "The resourced cards."
            },
            "amount": {
                "use": "required",
                "meaning": "The cards resourced."
            },
            "group": {
                "use": "optional",
                "meaning": "Shared by resources chosen at the same time, such as at setup."
            }
        }
    },
    {
        "name": "search",
        "meaning": "A deck is searched. A search is a search block only, never also a look block.",
        "fields": {
            "p": {
                "use": "required",
                "meaning": "The searching seat."
            },
            "src": {
                "use": "optional",
                "meaning": "The card whose ability searched. Absent only when that card is no entity when the block is written ([W-72])."
            },
            "targets": {
                "use": "optional",
                "meaning": "The cards chosen."
            },
            "options": {
                "use": "optional",
                "meaning": "The cards looked at."
            },
            "amount": {
                "use": "required",
                "meaning": "How many cards were looked at."
            }
        }
    },
    {
        "name": "look",
        "meaning": "Cards are looked at, other than in a search. A card shown to the other seat as it is drawn, and a card shown and then not played, are looks by the seat that saw them. Cards revealed to both seats at once are one look block for each seat.",
        "fields": {
            "p": {
                "use": "required",
                "meaning": "The seat that looked."
            },
            "src": {
                "use": "optional",
                "meaning": "The card whose ability let it look."
            },
            "targets": {
                "use": "required",
                "meaning": "The cards looked at."
            },
            "amount": {
                "use": "required",
                "meaning": "How many cards were looked at."
            }
        }
    },
    {
        "name": "choice",
        "meaning": "A choice that no other block's targets or options records is made: a mode, a yes or no, a number, a player, an order. A failed or declined disclose is a choice with `text` No.",
        "fields": {
            "p": {
                "use": "required",
                "meaning": "The choosing seat."
            },
            "src": {
                "use": "optional",
                "meaning": "The card whose ability asked for the choice."
            },
            "targets": {
                "use": "optional",
                "meaning": "What was chosen."
            },
            "options": {
                "use": "optional",
                "meaning": "What could have been chosen."
            },
            "amount": {
                "use": "optional",
                "meaning": "The number chosen, when the choice is a number."
            },
            "group": {
                "use": "optional",
                "meaning": "Shared by blind choices made without seeing each other."
            },
            "text": {
                "use": "optional",
                "shown": "withReferences",
                "meaning": "The option chosen, in the words both seats were shown (the label of a mode, a yes or a no), and nothing else."
            }
        }
    },
    {
        "name": "name",
        "meaning": "A name is chosen.",
        "fields": {
            "p": {
                "use": "required",
                "meaning": "The naming seat."
            },
            "src": {
                "use": "optional",
                "meaning": "The card whose ability asked for the name. Absent only when that card is no entity when the block is written ([W-72])."
            },
            "text": {
                "use": "required",
                "shown": "always",
                "meaning": "The chosen name, and nothing else."
            }
        }
    },
    {
        "name": "shuffle",
        "meaning": "A deck is shuffled, with or without entities shuffled into it.",
        "fields": {
            "p": {
                "use": "required",
                "meaning": "The seat whose deck it is."
            },
            "src": {
                "use": "optional",
                "meaning": "The card whose ability shuffled it."
            },
            "targets": {
                "use": "optional",
                "meaning": "The entities shuffled into the deck."
            },
            "amount": {
                "use": "required",
                "meaning": "The entities shuffled into the deck: 0 when none were."
            }
        }
    },
    {
        "name": "deck",
        "meaning": "Cards are put on the top or the bottom of a deck. Cards shuffled into a deck are a shuffle, and never also this.",
        "fields": {
            "p": {
                "use": "required",
                "meaning": "The seat whose deck it is."
            },
            "src": {
                "use": "optional",
                "meaning": "The card whose ability put them there."
            },
            "targets": {
                "use": "optional",
                "meaning": "The cards, in the order they were put there: of cards put on top, the last is the new top card. Only a card that is still an entity is named: a card that a look showed at an earlier step is no entity when it is put there ([W-24]), and is counted in `amount` only."
            },
            "amount": {
                "use": "required",
                "meaning": "The cards put there, named in `targets` or not."
            },
            "how": {
                "use": "required",
                "values": [
                    "top",
                    "bottom"
                ],
                "meaning": "Which end of the deck."
            },
            "group": {
                "use": "optional"
            }
        }
    },
    {
        "name": "pass",
        "meaning": "A seat passes.",
        "fields": {
            "p": {
                "use": "required",
                "meaning": "The passing seat."
            }
        }
    },
    {
        "name": "initiative",
        "meaning": "The initiative is taken.",
        "fields": {
            "p": {
                "use": "required",
                "meaning": "The seat that took it."
            },
            "src": {
                "use": "optional",
                "meaning": "The card whose ability gave it."
            }
        }
    },
    {
        "name": "plan",
        "meaning": "A seat takes the plan counter, in a format that has one. The card it draws and the card it puts on the bottom of its deck are blocks with this block as `parent`.",
        "fields": {
            "p": {
                "use": "required",
                "meaning": "The seat that took it."
            }
        }
    },
    {
        "name": "blast",
        "meaning": "A seat takes the blast counter, in a format that has one. The damage it deals is a damage block with this block as `parent`.",
        "fields": {
            "p": {
                "use": "required",
                "meaning": "The seat that took it."
            }
        }
    },
    {
        "name": "mulligan",
        "meaning": "A mulligan decision.",
        "fields": {
            "p": {
                "use": "required",
                "meaning": "The deciding seat."
            },
            "amount": {
                "use": "required",
                "meaning": "The cards shuffled back: 0 when the seat kept its hand."
            }
        }
    },
    {
        "name": "regroup",
        "meaning": "The regroup phase happens. Its records follow the phase: the draws, then the resources, then the readying (CR 5.5.1).",
        "fields": {}
    },
    {
        "name": "gameEnd",
        "meaning": "The game ends.",
        "fields": {
            "p": {
                "use": "optional",
                "meaning": "The winning seat; absent for a draw."
            },
            "how": {
                "use": "optional",
                "values": [
                    "base",
                    "concede",
                    "timeout"
                ],
                "meaning": "How the game ended: a base was defeated, a seat conceded, or a seat ran out of time."
            }
        }
    }
];
