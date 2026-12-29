// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: f1e0de4c1a977f3e
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '2388374331',
    title: 'Blue Leader',
    subtitle: 'Scarif Air Support',
    translatedTitles: { de: 'Blau Eins', es: 'Jefe Azul', it: 'Capo Blu' },
    type: 'unit',
    unique: true,
    cost: 3,
    power: 3,
    hp: 3,
    arena: 'space',
    aspects: ['command', 'heroism'],
    traits: ['fighter', 'rebel', 'vehicle'],
    keywords: ['ambush'],
    text: 'Ambush (When you play this unit, it may attack an enemy unit.)\nWhen Played: You may pay 2 resources. If you do, move this unit to the ground arena and give 2 Experience tokens to it. (It\'s a ground unit.)',
    printings: [
        { set: 'JTL', number: 96 },
    ],
});
