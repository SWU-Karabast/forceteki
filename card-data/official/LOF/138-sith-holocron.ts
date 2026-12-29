// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 90ef02f53c81f03f
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '0412810079',
    title: 'Sith Holocron',
    translatedTitles: { de: 'Sith-Holocron', es: 'Holocrón sith', fr: 'Holocron Sith', it: 'Holocron Sith' },
    type: 'upgrade',
    cost: 1,
    power: 0,
    hp: 0,
    aspects: ['aggression', 'villainy'],
    traits: ['item', 'sith'],
    keywords: [],
    text: 'Attach to a Force unit.\nAttached unit gains: “On Attack: You may deal 2 damage to a friendly unit. If you do, this unit gets +2/+0 for this attack.”',
    printings: [
        { set: 'LOF', number: 138 },
    ],
});
