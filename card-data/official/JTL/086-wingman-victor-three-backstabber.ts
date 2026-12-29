// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 22f7344da3a8a710
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '1911230033',
    title: 'Wingman Victor Three',
    subtitle: 'Backstabber',
    translatedTitles: { de: 'Flügelmann Victor Drei', es: 'Piloto de flanco Victor Tres', fr: 'Ailier Victor Trois', it: 'Gregario Victor Tre' },
    type: 'unit',
    unique: true,
    cost: 3,
    power: 4,
    hp: 3,
    arena: 'ground',
    aspects: ['command', 'villainy'],
    traits: ['imperial', 'pilot'],
    keywords: ['piloting'],
    pilotText: 'Piloting [1 resource Command Villainy] (You may play this as an upgrade on a friendly Vehicle without a Pilot.)\nWhen played as an upgrade: You may give an Experience token to a unit other than the attached unit.',
    printings: [
        { set: 'JTL', number: 86 },
    ],
});
