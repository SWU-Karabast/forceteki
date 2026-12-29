// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: fc5c7c8629bbe365
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '5907868016',
    title: 'Fighters for Freedom',
    translatedTitles: { de: 'Freiheitskämpfer', es: 'Luchadores por la libertad', fr: 'Combattants de la Liberté', it: 'Combattenti per la Libertà' },
    type: 'unit',
    cost: 3,
    power: 3,
    hp: 4,
    arena: 'ground',
    aspects: ['aggression', 'heroism'],
    traits: ['rebel', 'trooper'],
    keywords: ['saboteur'],
    text: 'Saboteur (When this unit attacks, ignore Sentinel and defeat the defender\'s Shields.)\nWhen you play another Aggression card: You may deal 1 damage to a base.',
    printings: [
        { set: 'SOR', number: 143 },
    ],
});
