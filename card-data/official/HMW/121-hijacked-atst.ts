// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 91bcb7413a838bf5
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '8707440461',
    title: 'Hijacked AT-ST',
    translatedTitles: { de: 'Gekaperter AT-ST', es: 'AT-ST capturado', fr: 'TR-TT Détourné', it: 'AT-ST Dirottato' },
    type: 'unit',
    cost: 5,
    power: 7,
    hp: 7,
    arena: 'ground',
    aspects: ['command', 'heroism'],
    traits: ['rebel', 'vehicle', 'walker'],
    keywords: ['overwhelm'],
    text: 'Overwhelm (When attacking an enemy unit, deal excess damage to the opponent\'s base.)\nWhen Played: This unit doesn\'t ready during the next regroup phase.',
    printings: [
        { set: 'HMW', number: 121 },
    ],
});
