// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: d679cfe7a3b0d301
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '0315522200',
    title: 'Black Sun Starfighter',
    translatedTitles: { de: 'Sternenjäger der Schwarzen Sonne', es: 'Caza estelar del Sol Negro', fr: 'Chasseur du Soleil Noir', it: 'Astrocaccia del Sole Nero' },
    type: 'unit',
    cost: 3,
    power: 3,
    hp: 2,
    arena: 'space',
    aspects: ['villainy'],
    traits: ['fighter', 'underworld', 'vehicle'],
    keywords: ['sentinel'],
    text: 'Sentinel (Enemy units in this arena must attack a Sentinel when they attack you.)',
    printings: [
        { set: 'SHD', number: 237 },
    ],
});
