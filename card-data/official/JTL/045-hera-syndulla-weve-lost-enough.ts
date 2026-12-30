// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: f600f6bf3a39b18e
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '9430527677',
    title: 'Hera Syndulla',
    subtitle: 'We\'ve Lost Enough',
    type: 'unit',
    unique: true,
    cost: 2,
    power: 2,
    hp: 3,
    arena: 'ground',
    aspects: ['heroism', 'vigilance'],
    traits: ['pilot', 'rebel', 'spectre', 'twi\'lek'],
    keywords: ['piloting', 'restore'],
    text: 'Restore 1 (When this unit attacks, heal 1 damage from your base.)',
    pilotText: 'Piloting [2 resources Vigilance Heroism] (You may play this as an upgrade on a friendly Vehicle without a Pilot.)\nAttached unit gains Restore 1.',
    printings: [
        { set: 'JTL', number: 45 },
    ],
});
