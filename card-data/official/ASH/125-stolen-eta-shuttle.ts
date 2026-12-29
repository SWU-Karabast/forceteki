// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 23e33a0d8bff346a
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '7063302069',
    title: 'Stolen Eta Shuttle',
    translatedTitles: { de: 'Gestohlenes Eta-Shuttle', es: 'Lanzadera clase Eta robada', fr: 'Navette Eta Volée', it: 'Navetta Eta Rubata' },
    type: 'unit',
    cost: 4,
    power: 3,
    hp: 5,
    arena: 'space',
    aspects: ['command'],
    traits: ['transport', 'vehicle'],
    keywords: ['hidden'],
    text: 'Hidden (This unit can\'t be attacked if it was played this phase.)\nWhile you have the initiative, this unit gets +2/+0.',
    printings: [
        { set: 'ASH', number: 125 },
    ],
});
