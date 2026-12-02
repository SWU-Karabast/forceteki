// GENERATED from schema/ and registry/ — do not edit

export const blockKinds = [
    {
        "name": "play",
        "meaning": "A card is played.",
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
                "meaning": "The resources paid."
            },
            "via": {
                "use": "optional",
                "meaning": "The card whose ability let it be played."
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
        "meaning": "A unit attacks.",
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
        "meaning": "An action ability is used, or an Epic Action other than deploying a leader. One use is one occurrence.",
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
            }
        }
    },
    {
        "name": "trigger",
        "meaning": "A triggered ability resolves, keyword triggers (Restore, Ambush, Shielded, Bounty and the like) included. Each resolution is one occurrence.",
        "fields": {
            "p": {
                "use": "required",
                "meaning": "The seat that controls the ability."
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
            }
        }
    },
    {
        "name": "damage",
        "meaning": "Damage is dealt. One occurrence is one amount of damage dealt at once to one or more targets.",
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
            }
        }
    },
    {
        "name": "heal",
        "meaning": "Damage is healed.",
        "fields": {
            "p": {
                "use": "required",
                "meaning": "The seat whose card healed it."
            },
            "src": {
                "use": "required",
                "meaning": "The card that healed it."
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
                "meaning": "The seat whose card defeated them."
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
                "use": "required",
                "meaning": "The card whose ability exhausted them."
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
                "use": "required",
                "meaning": "The card whose ability readied them."
            },
            "targets": {
                "use": "required",
                "meaning": "The cards that became ready."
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
        "meaning": "Cards are discarded from a hand or a deck. A card that reaches a discard pile any other way (an event that was played, a defeated unit or upgrade) is not discarded.",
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
                "use": "required",
                "meaning": "The discarded cards."
            },
            "amount": {
                "use": "required",
                "meaning": "The cards discarded."
            },
            "group": {
                "use": "optional",
                "meaning": "Shared by discards at the same time."
            }
        }
    },
    {
        "name": "resource",
        "meaning": "Cards are put into the resource row.",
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
                "use": "required",
                "meaning": "The card whose ability searched."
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
        "meaning": "Cards are looked at, other than in a search.",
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
        "meaning": "A choice that no other block's targets or options records is made: a mode, a yes or no, a number, a player, an order.",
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
                "use": "required",
                "meaning": "The card whose ability asked for the name."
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
        "meaning": "The regroup phase happens.",
        "fields": {}
    },
    {
        "name": "gameEnd",
        "meaning": "The game ends.",
        "fields": {
            "p": {
                "use": "optional",
                "meaning": "The winning seat; absent for a draw."
            }
        }
    }
];
