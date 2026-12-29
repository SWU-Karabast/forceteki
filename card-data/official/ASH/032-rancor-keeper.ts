// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: ad39b22706ea98f9
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '1069133190',
    title: 'Rancor Keeper',
    translatedTitles: { de: 'Rancor-Pfleger', es: 'Cuidador del rancor', fr: 'Gardien de Rancor', it: 'Custode del Rancor' },
    type: 'unit',
    cost: 2,
    power: 2,
    hp: 4,
    arena: 'ground',
    aspects: ['aggression', 'vigilance'],
    traits: ['underworld'],
    keywords: [],
    text: 'When a friendly unit is dealt damage and survives: Deal 1 damage to any number of bases. Use this ability only once each round.',
    printings: [
        { set: 'ASH', number: 32 },
    ],
});
