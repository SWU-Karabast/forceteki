// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 212e3f683dccae48
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '3874382333',
    title: 'Academy Graduate',
    type: 'unit',
    cost: 2,
    power: 1,
    hp: 2,
    arena: 'ground',
    aspects: ['vigilance'],
    traits: ['imperial', 'pilot'],
    keywords: ['piloting', 'sentinel'],
    text: 'Sentinel (Enemy units in this arena must attack a Sentinel when they attack you.)',
    pilotText: 'Piloting [2 resources Vigilance] (You may play this as an upgrade on a friendly Vehicle without a Pilot.)\nAttached unit gains Sentinel.',
    printings: [
        { set: 'JTL', number: 58 },
    ],
});
