// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 4eb05682459eb7d8
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '4240570958',
    title: 'Fireball',
    subtitle: 'An Explosion With Wings',
    translatedTitles: { es: 'Bola de Fuego' },
    type: 'unit',
    unique: true,
    cost: 2,
    power: 3,
    hp: 3,
    arena: 'space',
    aspects: ['cunning', 'heroism'],
    traits: ['fighter', 'resistance', 'vehicle'],
    keywords: ['ambush'],
    text: 'Ambush (When you play this unit, it may attack an enemy unit.)\nWhen the regroup phase starts: Deal 1 damage to this unit.',
    printings: [
        { set: 'JTL', number: 198 },
    ],
});
