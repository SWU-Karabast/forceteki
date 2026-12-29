// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 6a2c89717fc613f1
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '1785627279',
    title: 'Millennium Falcon',
    subtitle: 'Piece of Junk',
    translatedTitles: { de: 'Millennium Falke', es: 'Halcón Milenario', fr: 'Faucon Millenium' },
    type: 'unit',
    unique: true,
    cost: 3,
    power: 3,
    hp: 4,
    arena: 'space',
    aspects: ['cunning', 'heroism'],
    traits: ['transport', 'underworld', 'vehicle'],
    keywords: [],
    text: 'This unit enters play ready.\nWhen you ready cards during the regroup phase: Either pay 1 resource or return this unit to her owner\'s hand.',
    printings: [
        { set: 'SOR', number: 193 },
    ],
});
