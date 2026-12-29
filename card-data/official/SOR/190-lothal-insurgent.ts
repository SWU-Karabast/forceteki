// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 49db62a124b41671
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '1880931426',
    title: 'Lothal Insurgent',
    translatedTitles: { de: 'Aufständischer von Lothal', es: 'Insurgente de Lothal', fr: 'Insurgé de Lothal', it: 'Rivoluzionario di Lothal' },
    type: 'unit',
    cost: 2,
    power: 3,
    hp: 2,
    arena: 'ground',
    aspects: ['cunning', 'heroism'],
    traits: ['rebel'],
    keywords: [],
    text: 'When Played: If you played another card this phase, each opponent draws a card then discards a random card from their hand.',
    printings: [
        { set: 'SOR', number: 190 },
    ],
});
