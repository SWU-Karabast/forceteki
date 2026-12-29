// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 06cc5570cc763015
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '4650054790',
    title: 'Take Action',
    translatedTitles: { de: 'Geht zum Angriff über', es: 'Entrar en acción', fr: 'Passer à l\'Action', it: 'Passare all\'Azione' },
    type: 'event',
    cost: 3,
    aspects: ['aggression'],
    traits: ['tactic'],
    keywords: [],
    text: 'This event costs 1 resource less to play for each friendly leader unit.\nDeal 3 damage to a unit.',
    printings: [
        { set: 'TS26', number: 71 },
    ],
});
