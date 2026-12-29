// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 182558ebd6f32973
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '8965564231',
    title: 'Breach',
    translatedTitles: { de: 'Durchbruch', es: 'Brecha', fr: 'Brèche', it: 'Breccia' },
    type: 'event',
    cost: 2,
    aspects: ['command', 'villainy'],
    traits: ['tactic'],
    keywords: ['overwhelm'],
    text: 'A friendly unit deals damage equal to its power to an enemy unit in its arena. If the friendly unit has Overwhelm, deal the excess damage to an enemy base.',
    printings: [
        { set: 'HMW', number: 114 },
    ],
});
