// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 12cf888973de6882
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '7622279662',
    title: 'Vigilant Honor Guards',
    translatedTitles: { de: 'Wachsame Ehrengarde', es: 'Guardia de honor en alerta', fr: 'Gardes d\'Honneur Vigilants', it: 'Guardia d\'Onore Vigile' },
    type: 'unit',
    cost: 5,
    power: 4,
    hp: 6,
    arena: 'ground',
    aspects: ['heroism', 'vigilance'],
    traits: ['rebel'],
    keywords: ['sentinel'],
    text: 'While this unit is undamaged, it gains Sentinel. (Enemy units in this arena must attack a Sentinel when they attack you.)',
    printings: [
        { set: 'SOR', number: 48 },
    ],
});
