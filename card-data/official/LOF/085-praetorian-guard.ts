// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 7ab06886329b126b
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '5841324811',
    title: 'Praetorian Guard',
    translatedTitles: { de: 'Prätorianergarde', es: 'Guardia pretoriano', fr: 'Garde Prétorien', it: 'Guardia Pretoriana' },
    type: 'unit',
    cost: 3,
    power: 2,
    hp: 5,
    arena: 'ground',
    aspects: ['command', 'villainy'],
    traits: ['first order'],
    keywords: ['sentinel'],
    text: 'While you control a unit with 4 or more power, this unit gains Sentinel. (Enemy units in this arena must attack a Sentinel when they attack you.)',
    printings: [
        { set: 'LOF', number: 85 },
    ],
});
