// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 2a0bf580b15ea0f4
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '6272475624',
    title: 'Stolen AT-Hauler',
    translatedTitles: { de: 'Gestohlener AT-Schlepper', es: 'Transporte de AT robado', fr: 'Transport Blindé Volé', it: 'Trasportatore AT Rubato' },
    type: 'unit',
    cost: 3,
    power: 4,
    hp: 5,
    arena: 'space',
    aspects: ['cunning'],
    traits: ['transport', 'underworld', 'vehicle'],
    keywords: [],
    text: 'When Defeated: Choose an opponent. For this phase, they may play this unit from its owner\'s discard pile for free.',
    printings: [
        { set: 'JTL', number: 221 },
    ],
});
