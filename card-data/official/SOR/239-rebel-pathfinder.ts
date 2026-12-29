// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 6726bcba08d2c6c3
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '0046930738',
    title: 'Rebel Pathfinder',
    translatedTitles: { de: 'Rebellen-Pfadfinder', es: 'Señalizador rebelde', fr: 'Arpenteur Rebelle', it: 'Apripista Ribelle' },
    type: 'unit',
    cost: 2,
    power: 2,
    hp: 3,
    arena: 'ground',
    aspects: ['heroism'],
    traits: ['rebel', 'trooper'],
    keywords: ['saboteur'],
    text: 'Saboteur (When this unit attacks, ignore Sentinel and defeat the defender\'s Shields.)',
    printings: [
        { set: 'SOR', number: 239 },
        { set: 'SEC', number: 250 },
    ],
});
