// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 7692f5ba8cfa5f00
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '0201864172',
    title: 'Adventurer Sniper Rifle',
    translatedTitles: { de: 'Abenteurer-Präzisionsgewehr', es: 'Fusil de precisión Aventurero', fr: 'Fusil à Lunette de l\'Aventurier', it: 'Fucile di Precisione da Avventuriero' },
    type: 'upgrade',
    cost: 2,
    power: 0,
    hp: 0,
    aspects: ['vigilance'],
    traits: ['item', 'weapon'],
    keywords: [],
    text: 'Attach to a non-Vehicle unit.\nAttached unit gains: “Action [Exhaust]: Choose an undamaged non-leader ground unit. Its printed HP is considered to be 1 for this phase.”',
    printings: [
        { set: 'LAW', number: 126 },
    ],
});
