// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 4feb4d2bbeb2bae2
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '0611280923',
    title: 'Consular\'s Cruiser',
    translatedTitles: { de: 'Consular-Kreuzer', es: 'Crucero consular', fr: 'Croiseur Consulaire', it: 'Incrociatore del Consolato' },
    type: 'unit',
    cost: 5,
    power: 4,
    hp: 5,
    arena: 'space',
    aspects: ['command'],
    traits: ['republic', 'transport', 'vehicle'],
    keywords: ['sentinel'],
    text: 'Sentinel (Enemy units in this arena must attack a Sentinel when they attack you.)',
    printings: [
        { set: 'SEC', number: 117 },
    ],
});
