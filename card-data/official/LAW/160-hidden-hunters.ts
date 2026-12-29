// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 57221d5a49203174
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '3450378734',
    title: 'Hidden Hunters',
    translatedTitles: { de: 'Verborgene Jäger', es: 'Cazadores encubiertos', fr: 'Chasseurs Cachés', it: 'Cacciatori Nascosti' },
    type: 'unit',
    cost: 4,
    power: 4,
    hp: 5,
    arena: 'ground',
    aspects: ['command'],
    traits: ['bounty hunter'],
    keywords: ['hidden'],
    text: 'Hidden (This unit can\'t be attacked if it was played this phase.)',
    printings: [
        { set: 'LAW', number: 160 },
    ],
});
