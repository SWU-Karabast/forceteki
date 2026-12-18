// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 26b5cedaf53bacb7
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '5174764156',
    title: 'Kylo Ren',
    subtitle: 'We\'re Not Done Yet',
    type: 'leader',
    unique: true,
    cost: 7,
    power: 5,
    hp: 5,
    arena: 'ground',
    aspects: ['vigilance', 'villainy'],
    traits: ['first order', 'force'],
    keywords: ['sentinel'],
    text: 'Action [Exhaust]: Discard a card from your hand. If you discarded an upgrade this way, draw a card.',
    deployBox: 'Sentinel\nWhen Deployed: Play any number of upgrades from your discard pile on this unit (one at a time, paying their costs).',
    epicAction: 'Epic Action: If you control 7 or more resources, deploy this leader.',
    printings: [
        { set: 'LOF', number: 1 },
    ],
});
