// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 583882cd65659891
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '0283253814',
    title: 'Pack Guardian',
    translatedTitles: { de: 'Rudelwächter', es: 'Protector de la manada', fr: 'Gardien de la Meute', it: 'Guardiano del Branco' },
    type: 'unit',
    cost: 4,
    power: 5,
    hp: 4,
    arena: 'ground',
    aspects: ['heroism'],
    traits: ['creature'],
    keywords: ['sentinel'],
    text: 'While this unit is ready, it gains Sentinel. (Enemy units in this arena must attack a Sentinel when they attack you.)',
    printings: [
        { set: 'HMW', number: 259 },
    ],
});
