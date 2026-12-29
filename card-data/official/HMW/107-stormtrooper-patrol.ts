// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 4da44323afcd832c
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '3113478203',
    title: 'Stormtrooper Patrol',
    translatedTitles: { de: 'Sturmtruppen-Patrouille', es: 'Patrulla de soldados de asalto', fr: 'Patrouille de Stormtroopers', it: 'Pattuglia di Assaltatori' },
    type: 'unit',
    cost: 3,
    power: 2,
    hp: 4,
    arena: 'ground',
    aspects: ['command', 'villainy'],
    traits: ['imperial', 'trooper'],
    keywords: ['sentinel'],
    text: 'Sentinel (Enemy units in this arena must attack a Sentinel when they attack you.)\nWhile you control another unit that costs 3 or more, this unit gets +2/+0.',
    printings: [
        { set: 'HMW', number: 107 },
    ],
});
