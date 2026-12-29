// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 8c91a972d3294c36
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '7831643253',
    title: 'Red Squadron Y-Wing',
    translatedTitles: { de: 'Y-Flügler der Rot-Staffel', es: 'Ala-Y del Escuadrón Rojo', fr: 'Y-Wing de l\'Escadron Red', it: 'Ala-Y della Squadriglia Rossa' },
    type: 'unit',
    cost: 2,
    power: 1,
    hp: 3,
    arena: 'space',
    aspects: ['aggression', 'heroism'],
    traits: ['fighter', 'rebel', 'vehicle'],
    keywords: [],
    text: 'On Attack: Deal 3 indirect damage to the defending player. (They assign 3 unpreventable damage among their base and units.)',
    printings: [
        { set: 'JTL', number: 149 },
    ],
});
