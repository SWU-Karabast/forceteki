// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 5ae845e29891a0a0
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '1746195484',
    title: 'Jedha Agitator',
    translatedTitles: { de: 'Aufwiegler von Jedha', es: 'Alborotador de Jedha', fr: 'Agitateur de Jedha', it: 'Sobillatore di Jedha' },
    type: 'unit',
    cost: 2,
    power: 2,
    hp: 1,
    arena: 'ground',
    aspects: ['aggression'],
    traits: ['rebel'],
    keywords: ['saboteur'],
    text: 'Saboteur (When this unit attacks, ignore Sentinel and defeat the defender\'s Shields.)\nOn Attack: If you control a leader unit, deal 2 damage to a ground unit or a base.',
    printings: [
        { set: 'SOR', number: 158 },
    ],
});
