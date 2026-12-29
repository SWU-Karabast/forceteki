// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 29460738ffcc8efe
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '2628450872',
    title: 'Gungan Warrior',
    translatedTitles: { de: 'Gungan-Krieger', es: 'Guerrero gungan', fr: 'Guerrier Gungan', it: 'Guerriero Gungan' },
    type: 'unit',
    cost: 3,
    power: 3,
    hp: 2,
    arena: 'ground',
    aspects: ['heroism'],
    traits: ['gungan', 'trooper'],
    keywords: ['restore', 'shielded'],
    text: 'Shielded (When you play this unit, give a Shield token to it.)\nRestore 1 (When this unit attacks, heal 1 damage from your base.)',
    printings: [
        { set: 'LOF', number: 247 },
    ],
});
