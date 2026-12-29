// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 390ce9c5f15ff018
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '3800014209',
    title: 'Arena Acklay',
    subtitle: 'Screaming Predator',
    translatedTitles: { de: 'Acklay in der Arena', es: 'Acklay del coliseo', fr: 'Acklay de l\'Arène', it: 'Acklay dell\'Arena' },
    type: 'unit',
    unique: true,
    cost: 5,
    power: 5,
    hp: 6,
    arena: 'ground',
    aspects: ['aggression', 'villainy'],
    traits: ['creature'],
    keywords: [],
    text: 'When this unit is dealt damage and survives: Deal 2 damage to each enemy base.',
    printings: [
        { set: 'HMW', number: 156 },
    ],
});
