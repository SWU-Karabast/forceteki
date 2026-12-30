// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: b8395e4b45ce0bba
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '7317430733',
    title: 'Jabba the Hutt',
    subtitle: 'Eminence of Tatooine',
    type: 'unit',
    unique: true,
    cost: 4,
    power: 2,
    hp: 6,
    arena: 'ground',
    aspects: ['cunning', 'vigilance', 'villainy'],
    traits: ['hutt', 'underworld'],
    keywords: ['restore'],
    text: 'Restore 2\nWhen Played: You may return an upgrade to its owner\'s hand. If it\'s returned to your hand, you may play it for free.',
    printings: [
        { set: 'ASH', number: 42 },
    ],
});
