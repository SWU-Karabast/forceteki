// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 6e3468b00d5fdc85
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '5445166624',
    title: 'Clone Dive Trooper',
    translatedTitles: { de: 'Klon-Kampftaucher', es: 'Soldado clon buzo', fr: 'Plongeur de Combat Clone', it: 'Clone Soldato Sommozzatore' },
    type: 'unit',
    cost: 1,
    power: 2,
    hp: 1,
    arena: 'ground',
    aspects: ['cunning'],
    traits: ['clone', 'republic', 'trooper'],
    keywords: ['coordinate'],
    text: 'Coordinate — While this unit is attacking, the defending unit gets –2/–0. (Gain this ability while you control 3 or more units.)',
    printings: [
        { set: 'TWI', number: 205 },
    ],
});
