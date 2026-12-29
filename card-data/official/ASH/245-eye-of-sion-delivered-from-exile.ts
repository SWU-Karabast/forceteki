// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: d175512f81854c9b
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '0373634743',
    title: 'Eye of Sion',
    subtitle: 'Delivered from Exile',
    translatedTitles: { es: 'El Ojo de Sión', fr: 'Œil de Sion', it: 'Occhio di Sion' },
    type: 'unit',
    unique: true,
    cost: 7,
    power: 5,
    hp: 8,
    arena: 'space',
    aspects: ['villainy'],
    traits: ['imperial', 'transport', 'vehicle'],
    keywords: [],
    text: 'Action [Exhaust]: Search the top 8 cards of your deck for a unit that costs the same as or less than this unit\'s power. Play it for free. It enters play ready.',
    printings: [
        { set: 'ASH', number: 245 },
    ],
});
