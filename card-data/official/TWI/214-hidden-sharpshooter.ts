// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 0e2f2ea617767391
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '7953154930',
    title: 'Hidden Sharpshooter',
    translatedTitles: { de: 'Verborgener Scharfschütze', es: 'Tirador oculto', fr: 'Tireur d\'Élite Embusqué', it: 'Tiratore Scelto Nascosto' },
    type: 'unit',
    cost: 4,
    power: 4,
    hp: 3,
    arena: 'ground',
    aspects: ['cunning'],
    traits: ['clone', 'republic', 'trooper'],
    keywords: ['ambush'],
    text: 'Ambush (When you play this unit, it may attack an enemy unit.)',
    printings: [
        { set: 'TWI', number: 214 },
        { set: 'IC27', number: 173 },
    ],
});
