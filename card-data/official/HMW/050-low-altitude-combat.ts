// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 7537502cfd53e5ec
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '9783991030',
    title: 'Low Altitude Combat',
    translatedTitles: { de: 'Luftkampf in Bodennähe', es: 'Combate a baja altitud', fr: 'Combat à Basse Altitude', it: 'Combattimento a Bassa Quota' },
    type: 'event',
    cost: 2,
    aspects: ['command', 'cunning'],
    traits: ['tactic'],
    keywords: [],
    text: 'Move a space unit to the ground arena (it\'s now a ground unit). If you do, you may attack with a ground unit. It gets +2/+0 for this attack.',
    printings: [
        { set: 'HMW', number: 50 },
    ],
});
