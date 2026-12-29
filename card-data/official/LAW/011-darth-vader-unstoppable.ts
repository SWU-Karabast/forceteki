// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 88542103a551cbe7
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '2554022314',
    title: 'Darth Vader',
    subtitle: 'Unstoppable',
    translatedTitles: { fr: 'Dark Vador' },
    type: 'leader',
    unique: true,
    power: 6,
    hp: 8,
    arena: 'ground',
    aspects: ['aggression', 'villainy'],
    traits: ['force', 'imperial', 'sith'],
    keywords: [],
    text: 'Action [Exhaust, discard a card from your hand]: Deal 1 damage to a unit or base.',
    deployBox: 'On Attack: Discard any number of cards from your hand. Deal damage to a unit or base equal to the number of cards discarded this way.',
    epicAction: 'Epic Action: If you control 7 or more resources, deploy this leader.',
    printings: [
        { set: 'LAW', number: 11 },
    ],
});
