// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: e6a9aab81dcc8ceb
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '1759702973',
    title: 'General Grievous',
    subtitle: 'Scuttling to Safety',
    translatedTitles: { fr: 'Général Grievous', it: 'Generale Grievous' },
    type: 'unit',
    unique: true,
    cost: 2,
    power: 3,
    hp: 3,
    arena: 'ground',
    aspects: ['cunning', 'villainy'],
    traits: ['official', 'separatist'],
    keywords: ['hidden'],
    text: 'Hidden (This unit can\'t be attacked if he was played this phase.)\nOn Defense: Return this unit to his owner\'s hand (before damage is dealt).',
    printings: [
        { set: 'SEC', number: 187 },
    ],
});
