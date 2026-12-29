// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 2ac470145a2cb253
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '3905028200',
    title: 'Admiral Trench',
    subtitle: 'Chk-chk-chk-chk',
    translatedTitles: { es: 'Almirante Trench', fr: 'Amiral Trench', it: 'Ammiraglio Trench' },
    type: 'leader',
    unique: true,
    cost: 6,
    power: 4,
    hp: 5,
    arena: 'ground',
    aspects: ['cunning', 'villainy'],
    traits: ['official', 'separatist'],
    keywords: [],
    text: 'Action [Exhaust]: Discard a card that costs 3 or more from your hand. If you do, draw a card.',
    deployBox: 'When Deployed: Reveal the top 4 cards of your deck. An opponent discards 2 of them. Draw 1 of the remaining cards and discard the other.',
    epicAction: 'Action [3 resources, Exhaust]: If you control 6 or more resources, deploy this leader.',
    printings: [
        { set: 'JTL', number: 14 },
    ],
});
