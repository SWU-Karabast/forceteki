// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 7e2a357cc56eeccc
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '3377409249',
    title: 'Rogue Squadron Skirmisher',
    translatedTitles: { de: 'Kampfgleiter der Renegaten-Staffel', es: 'Hostigador del Escuadrón Pícaro', fr: 'Tirailleur de l\'Escadron Rogue', it: 'Schermagliatore della Squadriglia Rogue' },
    type: 'unit',
    cost: 6,
    power: 4,
    hp: 6,
    arena: 'ground',
    aspects: ['command', 'heroism'],
    traits: ['rebel', 'speeder', 'vehicle'],
    keywords: ['ambush'],
    text: 'Ambush (When you play this unit, it may attack an enemy unit.)\nWhen Played: Return a unit that costs 2 or less from your discard pile to your hand.',
    printings: [
        { set: 'SOR', number: 101 },
    ],
});
