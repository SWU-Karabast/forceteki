// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: b72a75785a6dc6b3
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '2301911685',
    title: 'Timely Reinforcements',
    type: 'event',
    cost: 5,
    aspects: ['command'],
    traits: ['tactic'],
    keywords: ['sentinel'],
    text: 'Choose an opponent. For every 2 resources they control, create an X-Wing token and give it Sentinel for this phase. (Enemy units in this arena must attack a Sentinel when they attack you.)',
    printings: [
        { set: 'JTL', number: 130 },
    ],
});
