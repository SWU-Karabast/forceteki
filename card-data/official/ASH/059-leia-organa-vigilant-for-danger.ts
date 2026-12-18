// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: ed5b49d9593c8961
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '8288798287',
    title: 'Leia Organa',
    subtitle: 'Vigilant for Danger',
    type: 'unit',
    unique: true,
    cost: 3,
    power: 3,
    hp: 4,
    arena: 'ground',
    aspects: ['heroism', 'vigilance'],
    traits: ['official', 'rebel'],
    keywords: ['support'],
    text: 'Support (When you play this unit, you may attack with another unit. It gains this unit\'s other abilities for this attack.)\nOn Attack: You may deal 1 damage to this unit. If you do, heal 2 damage from your base.',
    printings: [
        { set: 'ASH', number: 59 },
    ],
});
