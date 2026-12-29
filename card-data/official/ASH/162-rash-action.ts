// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 4ccf26fc02c95546
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '7252605094',
    title: 'Rash Action',
    translatedTitles: { de: 'Überstürzte Aktion', es: 'Acción impulsiva', fr: 'Action Irréfléchie', it: 'Azione Azzardata' },
    type: 'event',
    cost: 2,
    aspects: ['aggression', 'heroism'],
    traits: ['tactic'],
    keywords: [],
    text: 'Attack with a unit. For this attack, it gets +1/+0 and gains: “When Attack Ends: If this unit dealt combat damage to an opponent\'s base, that opponent discards a card.”',
    printings: [
        { set: 'ASH', number: 162 },
    ],
});
