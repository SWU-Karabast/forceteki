// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 4fef128d10940bf3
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
    text: 'Sentinel (Enemy units in this arena must attack a Sentinel when they attack you.)\nSmuggle [7 resources Command Villainy] (If this card is a resource, you may play it for its smuggle cost. Replace it with the top card of your deck.)',
    printings: [
        { set: 'SHD', number: 89 },
    ],
});
