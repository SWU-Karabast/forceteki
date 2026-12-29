// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 7b930d4edbb6b55b
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '0162722840',
    title: 'Death Squadron Star Destroyer',
    translatedTitles: { de: 'Sternenzerstörer des Todesschwadrons', es: 'Destructor estelar del Escuadrón de la Muerte', fr: 'Destroyer de l\'Escadron de la Mort', it: 'Star Destroyer della Squadriglia Death' },
    type: 'unit',
    cost: 7,
    power: 5,
    hp: 6,
    arena: 'space',
    aspects: ['vigilance', 'villainy'],
    traits: ['capital ship', 'imperial', 'vehicle'],
    keywords: ['sentinel'],
    text: 'Sentinel (Enemy units in this arena must attack a Sentinel when they attack you.)',
    printings: [
        { set: 'IBH', number: 79 },
    ],
});
