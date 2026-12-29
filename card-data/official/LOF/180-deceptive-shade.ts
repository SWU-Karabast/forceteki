// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 6f36e6ab381a0184
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '2554581368',
    title: 'Deceptive Shade',
    translatedTitles: { de: 'Trügerischer Schatten', es: 'Aparición engañosa', fr: 'Ombre Trompeuse', it: 'Ombra Ingannevole' },
    type: 'unit',
    cost: 2,
    power: 2,
    hp: 3,
    arena: 'ground',
    aspects: ['cunning', 'villainy'],
    traits: ['sith', 'undead'],
    keywords: ['ambush'],
    text: 'When Defeated: The next unit you play this phase gains Ambush for this phase.',
    printings: [
        { set: 'LOF', number: 180 },
    ],
});
