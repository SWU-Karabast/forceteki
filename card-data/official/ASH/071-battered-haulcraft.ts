// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 6908861fd1f98917
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '3515403989',
    title: 'Battered Haulcraft',
    translatedTitles: { de: 'Ramponiertes Frachtschiff', es: 'Remolcadora dañada', fr: 'Transport Cabossé', it: 'Nave Trasporto Malconcia' },
    type: 'unit',
    cost: 2,
    power: 2,
    hp: 3,
    arena: 'space',
    aspects: ['vigilance'],
    traits: ['transport', 'vehicle'],
    keywords: [],
    text: 'When Played: Deal 1 damage to this unit and 1 damage to an enemy space unit.',
    printings: [
        { set: 'ASH', number: 71 },
    ],
});
