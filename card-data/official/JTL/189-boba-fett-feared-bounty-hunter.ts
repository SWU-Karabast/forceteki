// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: b3b276fce28069cc
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '7700932371',
    title: 'Boba Fett',
    subtitle: 'Feared Bounty Hunter',
    type: 'unit',
    unique: true,
    cost: 5,
    power: 5,
    hp: 4,
    arena: 'ground',
    aspects: ['cunning', 'villainy'],
    traits: ['bounty hunter', 'pilot', 'underworld'],
    keywords: ['piloting', 'shielded'],
    text: 'Shielded',
    pilotText: 'Piloting [2 resources Cunning Villainy] \nWhen played as an upgrade: You may deal 1 damage to a unit. If attached unit is a Transport, you may deal 2 damage instead.',
    printings: [
        { set: 'JTL', number: 189 },
    ],
});
