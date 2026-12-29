// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: b398468cbe5764b3
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '8845972926',
    title: 'Falchion Ion Tank',
    translatedTitles: { de: 'Falchion-Ionenpanzer', es: 'Tanque iónico Bracamarte', fr: 'Tank Ionique Falchion', it: 'Carro Ionico Falchion' },
    type: 'unit',
    cost: 6,
    power: 4,
    hp: 6,
    arena: 'ground',
    aspects: ['vigilance'],
    traits: ['republic', 'tank', 'vehicle'],
    keywords: ['sentinel'],
    text: 'Sentinel (Enemy units in this arena must attack a Sentinel when they attack you.)',
    printings: [
        { set: 'TWI', number: 65 },
    ],
});
