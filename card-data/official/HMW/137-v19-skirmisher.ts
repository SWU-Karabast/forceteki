// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 5da32ba8c64bfbcd
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '2814980803',
    title: 'V-19 Skirmisher',
    translatedTitles: { de: 'V-19-Kampfflieger', es: 'V-19 hostigador', fr: 'Tirailleur V-19', it: 'V-19 Schermagliatore' },
    type: 'unit',
    cost: 3,
    power: 3,
    hp: 3,
    arena: 'space',
    aspects: ['command'],
    traits: ['fighter', 'republic', 'vehicle'],
    keywords: ['sentinel'],
    text: 'While you control 3 or more units, this unit gains Sentinel. (Enemy units in this arena must attack a Sentinel when they attack you.)',
    printings: [
        { set: 'HMW', number: 137 },
    ],
});
