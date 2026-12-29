// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 05a28a574d961978
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '4687650543',
    title: 'Assault Lander LAAT',
    translatedTitles: { de: 'TFAT/i-Truppentransporter', es: 'Cañonera LAAT de desembarco', fr: 'Atterrisseur d\'Assaut TABA', it: 'LAAT da Sbarco Militare' },
    type: 'unit',
    cost: 4,
    power: 3,
    hp: 5,
    arena: 'ground',
    aspects: ['aggression', 'command'],
    traits: ['republic', 'transport', 'vehicle'],
    keywords: [],
    text: 'When Played: Create 2 Clone Trooper tokens.\nWhen the regroup phase starts: Deal 4 damage to this unit.',
    printings: [
        { set: 'TS26', number: 23 },
    ],
});
