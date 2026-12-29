// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 8bf9cb3a472eb8e6
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '2703311384',
    title: 'Lurking Wampa',
    translatedTitles: { de: 'Lauernder Wampa', es: 'Wampa al acecho', fr: 'Wampa Rôdant', it: 'Wampa in Agguato' },
    type: 'unit',
    cost: 5,
    power: 6,
    hp: 5,
    arena: 'ground',
    aspects: ['cunning'],
    traits: ['creature'],
    keywords: ['hidden'],
    text: 'Hidden (This unit can\'t be attacked if it was played this phase.)',
    printings: [
        { set: 'HMW', number: 229 },
    ],
});
