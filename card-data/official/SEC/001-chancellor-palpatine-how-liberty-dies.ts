// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 1b188670af884498
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '1020365882',
    title: 'Chancellor Palpatine',
    subtitle: 'How Liberty Dies',
    translatedTitles: { de: 'Kanzler Palpatine', es: 'Canciller Palpatine', fr: 'Chancelier Palpatine', it: 'Cancelliere Palpatine' },
    type: 'leader',
    unique: true,
    cost: 7,
    power: 6,
    hp: 8,
    arena: 'ground',
    aspects: ['vigilance', 'villainy'],
    traits: ['official', 'republic'],
    keywords: ['plot'],
    text: 'Action [1 resource, Exhaust]: Search the top 5 cards of your deck for a card with Plot, reveal it, and draw it. (Put the other cards on the bottom of your deck in a random order.)',
    deployBox: 'When Deployed: The next card you play using Plot this phase costs 3 resources less.',
    epicAction: 'Epic Action: If you control 7 or more resources, deploy this leader.',
    printings: [
        { set: 'SEC', number: 1 },
    ],
});
