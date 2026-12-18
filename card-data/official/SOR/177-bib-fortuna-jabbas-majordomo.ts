// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 65c8f99d58695744
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '7870435409',
    title: 'Bib Fortuna',
    subtitle: 'Jabba\'s Majordomo',
    type: 'unit',
    unique: true,
    cost: 2,
    power: 1,
    hp: 3,
    arena: 'ground',
    aspects: ['cunning', 'villainy'],
    traits: ['twi\'lek', 'underworld'],
    keywords: ['shielded'],
    text: 'Shielded (When you play this unit, give him a Shield token.)\n\nAction [Exhaust]: Play an event from your hand. It costs [1 resource] less.',
    printings: [
        { set: 'SOR', number: 177 },
        { set: 'IC27', number: 139 },
    ],
});
