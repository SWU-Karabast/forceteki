// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 874beb92f0ffd4d5
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '7011917463',
    title: 'Kylo\'s TIE Silencer',
    subtitle: 'Follow My Lead',
    type: 'unit',
    unique: true,
    cost: 4,
    power: 4,
    hp: 4,
    arena: 'space',
    aspects: ['command', 'villainy'],
    traits: ['fighter', 'first order', 'vehicle'],
    keywords: ['restore'],
    text: 'Restore 1 (When this unit attacks, heal 1 damage from your base.)\nWhen this unit is discarded from your hand: For this phase, you may play it from your discard pile (paying its cost).',
    printings: [
        { set: 'IC27', number: 63 },
    ],
});
