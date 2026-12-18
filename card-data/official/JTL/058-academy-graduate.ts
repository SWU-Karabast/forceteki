// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: f56c8b5d6ef73725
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
    text: 'Sentinel (Units in this arena can\'t attack your non-Sentinel units or your base.)',
    pilotText: 'Piloting [2 resources Vigilance] (You may play this as an upgrade on a friendly Vehicle without a Pilot.)\nAttached unit gains Sentinel.',
    printings: [
        { set: 'JTL', number: 58 },
    ],
});
