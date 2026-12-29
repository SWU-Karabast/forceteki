// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 44b0d54012e2abcc
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '6903722220',
    title: 'Luke\'s Lightsaber',
    translatedTitles: { de: 'Lukes Lichtschwert', es: 'Sable de luz de Luke', fr: 'Sabre Laser de Luke', it: 'Spada Laser di Luke' },
    type: 'upgrade',
    unique: true,
    cost: 2,
    power: 0,
    hp: 0,
    aspects: ['heroism', 'vigilance'],
    traits: ['item', 'lightsaber', 'weapon'],
    keywords: [],
    text: 'Attach to a non-VEHICLE unit.\nWhen Played: If attached unit is Luke Skywalker, heal all damage from him and give a Shield token to him.',
    printings: [
        { set: 'SOR', number: 53 },
    ],
});
