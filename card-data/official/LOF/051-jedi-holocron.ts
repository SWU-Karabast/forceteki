// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: abc6619b6954aaa6
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '7377298352',
    title: 'Jedi Holocron',
    translatedTitles: { de: 'Jedi-Holocron', es: 'Holocrón jedi', fr: 'Holocron Jedi', it: 'Holocron Jedi' },
    type: 'upgrade',
    cost: 1,
    power: 0,
    hp: 0,
    aspects: ['heroism', 'vigilance'],
    traits: ['item', 'jedi'],
    keywords: [],
    text: 'Attach to a Force unit.\nAttached unit gains: “On Attack: You may heal 3 damage from another unit.”',
    printings: [
        { set: 'LOF', number: 51 },
    ],
});
