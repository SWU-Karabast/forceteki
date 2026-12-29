// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 0168022e22817483
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '2899934918',
    title: 'Grav Charge',
    translatedTitles: { de: 'Sprengsonde', es: 'Explosivo gravítico', fr: 'Charge Gravitationnelle', it: 'Carica Gravitazionale' },
    type: 'upgrade',
    cost: 1,
    power: 0,
    hp: 0,
    aspects: ['vigilance'],
    traits: ['condition', 'item', 'weapon'],
    keywords: [],
    text: 'When attached unit\'s attack ends: Deal 4 damage to it and defeat this upgrade.',
    printings: [
        { set: 'ASH', number: 85 },
    ],
});
