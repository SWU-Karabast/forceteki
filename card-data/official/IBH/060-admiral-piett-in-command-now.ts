// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: d9799a28e81d9c5e
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '0274964861',
    title: 'Admiral Piett',
    subtitle: 'In Command Now',
    translatedTitles: { es: 'Almirante Piett', fr: 'Amiral Piett', it: 'Ammiraglio Piett' },
    type: 'unit',
    unique: true,
    cost: 4,
    power: 2,
    hp: 5,
    arena: 'ground',
    aspects: ['vigilance', 'villainy'],
    traits: ['imperial', 'official'],
    keywords: [],
    text: 'On Attack: If you control a Aggression unit, draw a card.',
    printings: [
        { set: 'IBH', number: 60 },
        { set: 'IC27', number: 20 },
    ],
});
