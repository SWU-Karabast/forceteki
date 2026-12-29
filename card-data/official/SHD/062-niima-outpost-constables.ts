// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 3b56dc546aa68c17
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '6409922374',
    title: 'Niima Outpost Constables',
    translatedTitles: { de: 'Gesetzeshüter des Niima-Außenpostens', es: 'Guardias del Puesto de Niima', fr: 'Milice de l\'Avant-Poste Niima', it: 'Conestabili dell\'Avamposto di Niima' },
    type: 'unit',
    cost: 4,
    power: 2,
    hp: 6,
    arena: 'ground',
    aspects: ['vigilance'],
    traits: ['fringe'],
    keywords: ['sentinel'],
    text: 'Sentinel (Enemy units in this arena must attack a Sentinel when they attack you.)',
    printings: [
        { set: 'SHD', number: 62 },
    ],
});
