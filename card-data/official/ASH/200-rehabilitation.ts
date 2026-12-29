// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 3a9abf831fda15e4
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '9550024414',
    title: 'Rehabilitation',
    translatedTitles: { de: 'Resozialisierung', es: 'Rehabilitación', fr: 'Réhabilitation', it: 'Riabilitazione' },
    type: 'event',
    cost: 5,
    aspects: ['cunning', 'villainy'],
    traits: ['learned'],
    keywords: [],
    text: 'Choose a non-leader unit. Give that unit –3/–0 for this phase, then take control of it. At the start of the regroup phase, its owner takes control of it.',
    printings: [
        { set: 'ASH', number: 200 },
    ],
});
