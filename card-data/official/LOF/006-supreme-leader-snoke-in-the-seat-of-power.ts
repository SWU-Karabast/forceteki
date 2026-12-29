// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: b44ee4f1a63c3e81
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '9919167831',
    title: 'Supreme Leader Snoke',
    subtitle: 'In the Seat of Power',
    translatedTitles: { de: 'Oberster Anführer Snoke', es: 'Líder supremo Snoke', fr: 'Suprême Leader Snoke', it: 'Leader Supremo Snoke' },
    type: 'leader',
    unique: true,
    cost: 6,
    power: 4,
    hp: 7,
    arena: 'ground',
    aspects: ['command', 'villainy'],
    traits: ['first order', 'force', 'official'],
    keywords: [],
    text: 'Action [1 resource, Exhaust]: Give an Experience token to the unit with the most power among friendly Villainy units. (If multiple units are tied, choose one.)',
    deployBox: 'On Attack: Give an Experience token to the unit with the most power among friendly Villainy units.',
    epicAction: 'Epic Action: If you control 6 or more resources, deploy this leader.',
    printings: [
        { set: 'LOF', number: 6 },
    ],
});
