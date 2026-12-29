// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: d1de8336fb74f225
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '2147688448',
    title: 'Heroic Purrgil',
    translatedTitles: { de: 'Heldenhafter Purrgil', es: 'Purrgil heroico', fr: 'Purrgil Héroïque', it: 'Purrgil Eroico' },
    type: 'unit',
    cost: 5,
    power: 3,
    hp: 6,
    arena: 'space',
    aspects: ['cunning', 'heroism'],
    traits: ['creature'],
    keywords: ['ambush'],
    text: 'Ambush (When you play this unit, it may attack an enemy unit.)\nWhile attacking using Ambush, this unit gets +2/+0.',
    printings: [
        { set: 'ASH', number: 207 },
    ],
});
