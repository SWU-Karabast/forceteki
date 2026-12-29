// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: d8dd4b6ac1f72f47
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '4334684518',
    title: 'Tandem Assault',
    translatedTitles: { de: 'Tandem-Angriff', es: 'Ofensiva conjunta', fr: 'Assaut en Tandem', it: 'Assalto Combinato' },
    type: 'event',
    cost: 1,
    aspects: ['command'],
    traits: ['tactic'],
    keywords: [],
    text: 'Attack with a space unit. If you do, attack with a ground unit, and that ground unit gets +2/+0 for this attack.',
    printings: [
        { set: 'JTL', number: 124 },
        { set: 'IC27', number: 95 },
    ],
});
