// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: b54a4a020a34f1de
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '2614961429',
    title: 'AT-ST Raider',
    translatedTitles: { de: 'AT-ST-Räuber', es: 'AT–ST incursor', fr: 'TR-TT Raider', it: 'AT-ST dei Predoni' },
    type: 'unit',
    cost: 4,
    power: 4,
    hp: 5,
    arena: 'ground',
    aspects: ['command', 'villainy'],
    traits: ['vehicle', 'walker'],
    keywords: ['ambush'],
    text: 'While you control another non-Cunning unit, this unit gains Ambush. (When you play this unit, it may attack an enemy unit.)',
    printings: [
        { set: 'ASH', number: 98 },
    ],
});
