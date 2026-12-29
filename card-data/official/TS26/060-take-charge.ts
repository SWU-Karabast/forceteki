// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 3acac67b05411626
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '4540524041',
    title: 'Take Charge',
    translatedTitles: { de: 'Geht das Problem an', es: 'Asumir el mando', fr: 'Prendre en Charge', it: 'Prendere il Controllo' },
    type: 'event',
    cost: 3,
    aspects: ['command'],
    traits: ['tactic'],
    keywords: [],
    text: 'This event costs 1 resource less to play for each friendly leader unit.\nGive an Experience token to each of up to 3 units.',
    printings: [
        { set: 'TS26', number: 60 },
    ],
});
