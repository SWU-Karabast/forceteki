// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: a0f9875612e0766c
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '4921363233',
    title: 'Wingman Victor Two',
    subtitle: 'Mauler Mithel',
    translatedTitles: { de: 'Flügelmann Victor Zwei', es: 'Piloto de flanco Victor Dos', fr: 'Ailier Victor Deux', it: 'Gregario Victor Due' },
    type: 'unit',
    unique: true,
    cost: 2,
    power: 3,
    hp: 2,
    arena: 'ground',
    aspects: ['command', 'villainy'],
    traits: ['imperial', 'pilot'],
    keywords: ['piloting'],
    pilotText: 'Piloting [1 resource Command Villainy] (You may play this as an upgrade on a friendly Vehicle without a Pilot.)\nWhen played as an upgrade: Create a TIE Fighter token.',
    printings: [
        { set: 'JTL', number: 84 },
    ],
});
