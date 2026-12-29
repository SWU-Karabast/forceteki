// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 49c7ebaea2a2082b
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '1494966475',
    title: 'Quarren Contractor',
    translatedTitles: { de: 'Angeheuerter Quarren', es: 'Contratista quarren', fr: 'Sous-Traitant Quarren', it: 'Quarren Prezzolato' },
    type: 'unit',
    cost: 4,
    power: 3,
    hp: 4,
    arena: 'ground',
    aspects: ['aggression', 'command'],
    traits: ['underworld'],
    keywords: ['grit', 'sentinel'],
    text: 'Sentinel (Enemy units in this arena must attack a Sentinel when they attack you.)\nGrit (This unit gets +1/+0 for each damage on it.)',
    printings: [
        { set: 'LAW', number: 60 },
    ],
});
