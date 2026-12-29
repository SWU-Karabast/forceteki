// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 34c862d9cae4ef51
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '8552719712',
    title: 'Pirate Battle Tank',
    type: 'unit',
    cost: 6,
    power: 4,
    hp: 6,
    arena: 'ground',
    aspects: ['command', 'villainy'],
    traits: ['tank', 'underworld', 'vehicle'],
    keywords: ['sentinel', 'smuggle'],
    text: 'Sentinel (Units in this arena can\'t attack your non-Sentinel units or your base.)\nSmuggle [7 resources Command Villainy] (If this card is a resource, you may play it for its smuggle cost. Replace it with the top card of your deck.)',
    printings: [
        { set: 'SHD', number: 89 },
    ],
});
