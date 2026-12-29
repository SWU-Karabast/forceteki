// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 4d9e1a14315b17e8
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '1805986989',
    title: 'Modded Cohort',
    translatedTitles: { de: 'Cyborg-Gang', es: 'Motera modificada', fr: 'Cohorte des Modifiés', it: 'Compare dei Mod' },
    type: 'unit',
    cost: 4,
    power: 2,
    hp: 4,
    arena: 'ground',
    aspects: ['command', 'heroism'],
    traits: ['underworld'],
    keywords: ['ambush', 'raid'],
    text: 'Ambush (When you play this unit, it may attack an enemy unit.)\nRaid 2 (This unit gets +2/+0 while attacking.)',
    printings: [
        { set: 'SHD', number: 100 },
    ],
});
