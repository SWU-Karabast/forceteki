// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 695004b8438ad6d0
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '9432909087',
    title: 'Auzituck Avenger',
    translatedTitles: { de: 'Auzituck-Rächer', es: 'Auzituck vengadora', fr: 'Auzituck Revanchard', it: 'Auzituck Vendicatrice' },
    type: 'unit',
    cost: 5,
    power: 4,
    hp: 4,
    arena: 'space',
    aspects: ['command', 'heroism'],
    traits: ['fighter', 'vehicle'],
    keywords: ['raid', 'restore'],
    text: 'Raid 2 (This unit gets +2/+0 while attacking.)\nRestore 2 (When this unit attacks, heal 2 damage from your base.)',
    printings: [
        { set: 'HMW', number: 120 },
    ],
});
