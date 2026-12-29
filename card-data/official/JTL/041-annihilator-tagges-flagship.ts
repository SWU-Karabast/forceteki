// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: b30526c4de6e800e
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '8582806124',
    title: 'Annihilator',
    subtitle: 'Tagge\'s Flagship',
    translatedTitles: { es: 'Aniquilador' },
    type: 'unit',
    unique: true,
    cost: 11,
    power: 12,
    hp: 12,
    arena: 'space',
    aspects: ['vigilance', 'villainy'],
    traits: ['capital ship', 'imperial', 'vehicle'],
    keywords: [],
    text: 'When Played/When Defeated: You may defeat an enemy unit. If you do, search its controller\'s deck and hand for each card with that unit\'s name and discard them. (They shuffle their deck.)',
    printings: [
        { set: 'JTL', number: 41 },
    ],
});
