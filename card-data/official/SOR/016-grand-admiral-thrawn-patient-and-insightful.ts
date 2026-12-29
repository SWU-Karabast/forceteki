// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 4f83697f9018496e
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '1951911851',
    title: 'Grand Admiral Thrawn',
    subtitle: 'Patient and Insightful',
    translatedTitles: { de: 'Großadmiral Thrawn', es: 'Gran Almirante Thrawn', fr: 'Grand Amiral Thrawn', it: 'Grand\'Ammiraglio Thrawn' },
    type: 'leader',
    unique: true,
    cost: 6,
    power: 3,
    hp: 9,
    arena: 'ground',
    aspects: ['cunning', 'villainy'],
    traits: ['imperial', 'official'],
    keywords: [],
    text: 'When the action phase starts: Look at the top card of each player\'s deck.\nAction [1 resource, Exhaust]: Reveal the top card of any player\'s deck. Exhaust a unit that costs the same as or less than the revealed card.',
    deployBox: 'When the action phase starts: Look at the top card of each player\'s deck.\nOn Attack: You may reveal the top card of any player\'s deck. Exhaust a unit that costs the same as or less than the revealed card.',
    epicAction: 'Epic Action: If you control 6 or more resources, deploy this leader.',
    printings: [
        { set: 'SOR', number: 16 },
    ],
});
