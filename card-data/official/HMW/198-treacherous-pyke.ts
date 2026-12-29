// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 029d650919a573a5
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '8767838857',
    title: 'Treacherous Pyke',
    translatedTitles: { de: 'Hinterhältiger Pyke', es: 'Pyke traicionero', fr: 'Pyke Perfide', it: 'Pyke Insidioso' },
    type: 'unit',
    cost: 2,
    power: 3,
    hp: 1,
    arena: 'ground',
    aspects: ['cunning', 'villainy'],
    traits: ['underworld'],
    keywords: ['ambush', 'saboteur'],
    text: 'Ambush (When you play this unit, it may attack an enemy unit.)\nSaboteur (When this unit attacks, ignore Sentinel and defeat the defender\'s Shields.)',
    printings: [
        { set: 'HMW', number: 198 },
    ],
});
