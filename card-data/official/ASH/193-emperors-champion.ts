// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: b66355be8be076a7
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '7066493287',
    title: 'Emperor\'s Champion',
    translatedTitles: { de: 'Streiter des Imperators', es: 'Adalid del Emperador', fr: 'Champion de l\'Empereur', it: 'Campione dell\'Imperatore' },
    type: 'unit',
    cost: 4,
    power: 3,
    hp: 5,
    arena: 'ground',
    aspects: ['cunning', 'villainy'],
    traits: ['imperial'],
    keywords: ['saboteur', 'shielded'],
    text: 'Shielded (When you play this unit, give a Shield token to it.)\nSaboteur (When this unit attacks, ignore Sentinel and defeat the defender\'s Shields.)',
    printings: [
        { set: 'ASH', number: 193 },
    ],
});
