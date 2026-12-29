// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: d5119850a1213fac
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '0144344845',
    title: 'Rebel Infiltrators',
    translatedTitles: { de: 'Rebellen-Infiltratoren', es: 'Comando de infiltración rebelde', fr: 'Infiltrateurs Rebelles', it: 'Infiltratori Ribelli' },
    type: 'unit',
    cost: 5,
    power: 4,
    hp: 6,
    arena: 'ground',
    aspects: ['heroism'],
    traits: ['rebel', 'trooper'],
    keywords: ['restore', 'saboteur'],
    text: 'Restore 1 (When this unit attacks, heal 1 damage from your base.)\nSaboteur (When this unit attacks, ignore Sentinel and defeat the defender\'s Shields.)',
    printings: [
        { set: 'ASH', number: 256 },
    ],
});
