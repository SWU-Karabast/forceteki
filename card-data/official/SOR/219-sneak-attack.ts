// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 0b3cd0d93e4d2b16
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '3426168686',
    title: 'Sneak Attack',
    translatedTitles: { de: 'Schleichangriff', es: 'Ataque inesperado', fr: 'Attaque Furtive', it: 'Attacco Furtivo' },
    type: 'event',
    cost: 2,
    aspects: ['cunning'],
    traits: ['trick'],
    keywords: [],
    text: 'Play a unit from your hand. It costs 3 resources less and enters play ready. At the start of the regroup phase, defeat it.',
    printings: [
        { set: 'SOR', number: 219 },
    ],
});
