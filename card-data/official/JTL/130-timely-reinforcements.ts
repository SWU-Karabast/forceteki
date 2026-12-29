// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 72907edea6a68bec
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '2301911685',
    title: 'Timely Reinforcements',
    translatedTitles: { de: 'Rasche Verstärkung', es: 'Refuerzos oportunos', fr: 'Renforts à Point Nommé', it: 'Rinforzi Provvidenziali' },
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
