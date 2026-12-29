// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: b7b27c3cc3395d19
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '1521329961',
    title: 'Unruly Astromech',
    translatedTitles: { de: 'Widerspenstiger Astromech', es: 'Droide astromecánico temperamental', fr: 'Astromech Indiscipliné', it: 'Astromeccanico Indisciplinato' },
    type: 'unit',
    cost: 3,
    power: 3,
    hp: 2,
    arena: 'ground',
    aspects: ['cunning'],
    traits: ['droid'],
    keywords: ['hidden'],
    text: 'Hidden (This unit can\'t be attacked if it was played this phase.)\nWhen Defeated: Exhaust an enemy unit.',
    printings: [
        { set: 'SEC', number: 221 },
    ],
});
