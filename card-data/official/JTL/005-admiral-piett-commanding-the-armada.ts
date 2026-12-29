// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: ba9307cda4f0048a
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '4030832630',
    title: 'Admiral Piett',
    subtitle: 'Commanding the Armada',
    translatedTitles: { es: 'Almirante Piett', fr: 'Amiral Piett', it: 'Ammiraglio Piett' },
    type: 'leader',
    unique: true,
    cost: 5,
    power: 2,
    hp: 7,
    arena: 'ground',
    aspects: ['command', 'villainy'],
    traits: ['imperial', 'official'],
    keywords: [],
    text: 'Action [Exhaust]: Play a Capital Ship unit from your hand. It costs 1 resource less.',
    deployBox: 'Each Capital Ship unit you play costs 2 resources less.',
    epicAction: 'Epic Action: If you control 5 or more resources, deploy this leader.',
    printings: [
        { set: 'JTL', number: 5 },
    ],
});
