// Other wrong or missing fields in the official data.
//
// A keyword only takes effect when the card's text also starts a line with it (KeywordHelpers), so a keyword
// missing from the list disables it, while an extra one (a keyword the card gives to other units) is harmless;
// the extra ones are removed anyway, to keep each card's keywords its own.

import { Aspect, KeywordName, Trait } from '../../../server/game/core/Constants';
import type { CardPatches, ICardPatch } from './index';

const plotOnly: ICardPatch = {
    reason: 'lists keywords it gives to other units',
    fields: { keywords: [KeywordName.Plot] },
};

export const cardCorrections: CardPatches = {
    // Keywords
    'anakin-skywalker#what-it-takes-to-win': {
        reason: 'Overwhelm (on its deployed side) is missing from its keywords',
        fields: { keywords: [KeywordName.Overwhelm] },
    },
    'count-dooku#face-of-the-confederacy': {
        reason: 'Overwhelm (on its deployed side) is missing from its keywords',
        fields: { keywords: [KeywordName.Overwhelm, KeywordName.Exploit] },
    },
    'wedge-antilles#leader-of-red-squadron': {
        reason: 'lists Piloting, which it gives rather than has',
        fields: { keywords: [] },
    },
    'omega#close-your-eyes-and-focus': {
        reason: 'lists Grit, which its deployed side gives rather than has',
        fields: { keywords: [] },
    },
    'chancellor-palpatine#i-am-the-senate': plotOnly,
    'fully-armed-and-operational': plotOnly,
    'hondo-ohnaka#you-better-hurry': plotOnly,
    'naboo-royal-starship#fit-for-a-queen': plotOnly,
    'remote-escort-tank': plotOnly,
    'tala-durith#i-can-get-you-inside': plotOnly,

    // Text
    'bazine-netal#spy-for-the-first-order': {
        reason: 'has another card\'s text',
        fields: { text: 'When Played: Look at an opponent\'s hand. You may discard 1 of those cards. If you do, that player draws a card.\nSmuggle [4 resources Cunning Villainy]' },
    },
    'bokatan-kryze#princess-in-exile': {
        reason: 'the leader side has the deployed side\'s text',
        fields: { text: 'Action [Exhaust]: If you attacked with a Mandalorian unit this phase, deal 1 damage to a unit.' },
    },
    'maul#shadow-collective-visionary': {
        reason: 'its keywords share a line, and the engine only finds a keyword at the start of one',
        fields: { text: 'Ambush\nOverwhelm\nOn Attack: You may choose another friendly Underworld unit. If you do, all combat damage that would be dealt to this unit during this attack is dealt to the chosen unit instead.' },
    },
    'nute-gunray#vindictive-viceroy': {
        reason: 'has another leader\'s text on both sides',
        fields: {
            text: 'Action [Exhaust]: If 2 or more friendly units were defeated this phase, create a Battle Droid token.',
            deployBox: 'On Attack: Create a Battle Droid token.',
        },
    },
    'r2d2#artooooooooo': {
        reason: 'the 0 cost icon is missing from its Piloting cost',
        fields: { pilotText: 'Piloting [0 resources Heroism]\nThis upgrade can be played on a friendly Vehicle unit with a Pilot on it.\nAttached unit gains: “You may play or deploy 1 additional Pilot on this unit.”' },
    },

    // Other fields
    'gungan-battle-wagon': {
        reason: 'its aspect is missing',
        fields: { aspects: [Aspect.Cunning] },
    },
    'the-mandalorians-rifle': {
        reason: 'not marked unique',
        fields: { unique: true },
    },
    'aayla-secura#master-of-the-blade': {
        reason: 'the Twi\'lek trait is missing',
        fields: { traits: [Trait.Force, Trait.Jedi, Trait.Republic, Trait.Twilek] },
    },
    'mayors-majordomo#no-problem-groveling': {
        reason: 'errata adds the Twi\'lek trait',
        fields: { traits: [Trait.Official, Trait.Twilek] },
    },
};
