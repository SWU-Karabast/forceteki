// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 82d970f55e3afbb7
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '2463919106',
    title: 'Milodon Rider',
    translatedTitles: { de: 'Milodon-Reiter', es: 'Jinete de milodón', fr: 'Chevaucheur de Milodon', it: 'Cavalcatore di Milodon' },
    type: 'unit',
    cost: 6,
    power: 5,
    hp: 6,
    arena: 'ground',
    aspects: ['cunning'],
    traits: ['creature', 'fringe'],
    keywords: ['ambush'],
    text: 'Ambush (When you play this unit, it may attack an enemy unit.)\nWhen Played: You may return another friendly non-leader unit to its owner\'s hand.',
    printings: [
        { set: 'LAW', number: 240 },
    ],
});
