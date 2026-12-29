// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 424f0f07816113cc
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '9981313319',
    title: 'Twin Laser Turret',
    translatedTitles: { de: 'Zwillingslaser-Geschützturm', es: 'Torreta láser doble', fr: 'Tourelle à Lasers Jumelés', it: 'Torretta Laser Doppia' },
    type: 'upgrade',
    cost: 2,
    power: 0,
    hp: 0,
    aspects: ['aggression'],
    traits: ['modification', 'weapon'],
    keywords: [],
    text: 'Attach to a Vehicle unit.\nAttached unit gains: “On Attack: Deal 1 damage to each of up to 2 units in this arena.”',
    printings: [
        { set: 'JTL', number: 172 },
    ],
});
