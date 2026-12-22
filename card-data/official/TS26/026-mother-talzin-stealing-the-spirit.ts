// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: b16fa37a96b5886c
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '6272807676',
    title: 'Mother Talzin',
    subtitle: 'Stealing the Spirit',
    type: 'unit',
    unique: true,
    cost: 5,
    power: 5,
    hp: 4,
    arena: 'ground',
    aspects: ['command', 'cunning', 'villainy'],
    traits: ['force', 'night'],
    keywords: ['sentinel'],
    text: 'Sentinel\nWhen Defeated: Look at an opponent\'s hand and discard a card from it. If you do, they draw a card. If the discarded card is a unit, for this phase you may play it from their discard pile, ignoring its aspect penalties.',
    printings: [
        { set: 'TS26', number: 26 },
    ],
});
