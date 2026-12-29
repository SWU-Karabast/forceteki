// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 81854fd14b98b185
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '7012013186',
    title: 'Priestesses of the Force',
    subtitle: 'Eternal',
    translatedTitles: { de: 'Priesterinnen der Macht', es: 'Sacerdotisas de la Fuerza', fr: 'Prêtresses de la Force', it: 'Sacerdotesse della Forza' },
    type: 'unit',
    unique: true,
    cost: 7,
    power: 6,
    hp: 8,
    arena: 'ground',
    aspects: ['vigilance'],
    traits: ['force'],
    keywords: [],
    text: 'When Played: You may use the Force (lose your Force token). If you do, give a Shield token to each of up to 5 units.',
    printings: [
        { set: 'LOF', number: 72 },
    ],
});
