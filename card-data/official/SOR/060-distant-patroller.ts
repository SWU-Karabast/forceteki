// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 71fec34dbead04da
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '8333567388',
    title: 'Distant Patroller',
    translatedTitles: { de: 'Außenpatrouille', es: 'Patrulla remota', fr: 'Patrouilleur de Contrées Lointaines', it: 'Pattugliatore a Lungo Raggio' },
    type: 'unit',
    cost: 2,
    power: 2,
    hp: 1,
    arena: 'space',
    aspects: ['vigilance'],
    traits: ['fighter', 'fringe', 'vehicle'],
    keywords: [],
    text: 'When Defeated: You may give a Shield token to a Vigilance unit.',
    printings: [
        { set: 'SOR', number: 60 },
    ],
});
