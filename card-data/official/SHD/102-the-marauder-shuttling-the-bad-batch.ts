// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 98db93bc171504a2
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '2143627819',
    title: 'The Marauder',
    subtitle: 'Shuttling the Bad Batch',
    translatedTitles: { de: 'Marauder', es: 'Merodeador', fr: 'Le Marauder', it: 'Marauder' },
    type: 'unit',
    unique: true,
    cost: 5,
    power: 4,
    hp: 5,
    arena: 'space',
    aspects: ['command', 'heroism'],
    traits: ['fringe', 'transport', 'vehicle'],
    keywords: ['ambush'],
    text: 'Ambush\nWhen Played: Choose a card in your discard pile. Resource it if it shares a name with a unit you control.',
    printings: [
        { set: 'SHD', number: 102 },
    ],
});
