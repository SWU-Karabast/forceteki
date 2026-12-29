// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 85a393d5f22e7cea
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '6208347478',
    title: 'Chopper',
    subtitle: 'Metal Menace',
    type: 'unit',
    unique: true,
    cost: 1,
    power: 1,
    hp: 3,
    arena: 'ground',
    aspects: ['cunning', 'heroism'],
    traits: ['droid', 'rebel', 'spectre'],
    keywords: ['raid'],
    text: 'While you control another SPECTRE unit, this unit gains Raid 1.\n\nOn Attack: Discard a card from the defending player\'s deck. If it\'s an event, exhaust a resource that player controls.',
    printings: [
        { set: 'SOR', number: 188 },
    ],
});
