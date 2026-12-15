// Leaders whose back face the official data gets wrong: double-sided leaders whose back is a different character
// (the engine reads the back from the `backSide*` fields), and leaders whose deployed side is stored on another card.

import { Aspect, Trait } from '../../../server/game/core/Constants';
import type { CardPatches } from './index';

export const specialLeaders: CardPatches = {
    'chancellor-palpatine#playing-both-sides': {
        reason: 'flips to Darth Sidious, which the official data does not describe; a leader that never deploys has no deploy cost, power or HP',
        fields: {
            cost: null,
            power: null,
            hp: null,
            aspects: [Aspect.Cunning, Aspect.Heroism],
            backSideTitle: 'Darth Sidious',
            backSideAspects: [Aspect.Cunning, Aspect.Villainy],
            backSideTraits: [Trait.Force, Trait.Separatist, Trait.Sith],
        },
    },
    'grand-moff-tarkin#tyrant-of-the-outer-rim': {
        reason: 'deploys as The Death Star, which the official data does not describe',
        fields: {
            backSideTitle: 'The Death Star',
            backSideSubtitle: 'Icon of Tyranny',
            backSideTraits: [Trait.Imperial, Trait.Vehicle, Trait.CapitalShip],
        },
    },

    // The official data puts each of these leaders' deployed side (its stats) on a unit with the same subtitle, so the
    // leader has no deploy cost. Its deployed text is right.
    'boba-fett#any-methods-necessary': {
        reason: 'deployed side is on Darth Vader | Any Methods Necessary',
        fields: { cost: 6 },
    },
    'darth-vader#unstoppable': {
        reason: 'deployed side is on Red Three | Unstoppable',
        fields: { cost: 7 },
    },
    'padme-amidala#follow-my-lead': {
        reason: 'deployed side is on Kylo\'s TIE Silencer | Follow My Lead',
        fields: { cost: 6 },
    },
};
