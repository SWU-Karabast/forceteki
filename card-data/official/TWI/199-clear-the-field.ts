// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 5f1f5be17598d77b
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '9620454519',
    title: 'Clear the Field',
    translatedTitles: { de: 'Das Feld räumen', es: 'Despejar el terreno', fr: 'Libérer le Terrain', it: 'Sgombrare il Campo' },
    type: 'event',
    cost: 2,
    aspects: ['cunning', 'heroism'],
    traits: ['tactic'],
    keywords: [],
    text: 'Choose a non-leader unit that costs 3 or less. Return it and each enemy non-leader unit with the same name as it to their owners\' hands.',
    printings: [
        { set: 'TWI', number: 199 },
    ],
});
