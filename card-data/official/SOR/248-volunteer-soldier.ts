// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 05b37c422db26165
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '4111616117',
    title: 'Volunteer Soldier',
    translatedTitles: { de: 'Soldatin aus freiem Willen', es: 'Soldado voluntaria', fr: 'Soldat Volontaire', it: 'Soldato Volontaria' },
    type: 'unit',
    cost: 3,
    power: 2,
    hp: 3,
    arena: 'ground',
    aspects: [],
    traits: ['trooper'],
    keywords: ['raid'],
    text: 'Raid 1 (This unit gets +1/+0 while attacking.)\nIf you control a TROOPER unit, this unit costs 1 resource less to play.',
    printings: [
        { set: 'SOR', number: 248 },
        { set: 'TWI', number: 254 },
    ],
});
