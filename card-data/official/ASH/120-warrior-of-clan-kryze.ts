// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: d6d4a9c9c0a62c59
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '7767602903',
    title: 'Warrior of Clan Kryze',
    translatedTitles: { de: 'Krieger vom Clan Kryze', es: 'Guerrero del clan Kryze', fr: 'Guerrier du Clan Kryze', it: 'Guerriera del Clan Kryze' },
    type: 'unit',
    cost: 2,
    power: 2,
    hp: 3,
    arena: 'ground',
    aspects: ['command'],
    traits: ['mandalorian', 'trooper'],
    keywords: ['sentinel'],
    text: 'While you control another exhausted unit, this unit gains Sentinel. (Enemy units in this arena must attack a Sentinel when they attack you.)',
    printings: [
        { set: 'ASH', number: 120 },
    ],
});
