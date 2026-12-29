// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: f026279ff3e3446f
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '8500401413',
    title: 'Red Five',
    subtitle: 'Running the Trench',
    translatedTitles: { de: 'Rot Fünf', es: 'Rojo Cinco', fr: 'Red Cinq', it: 'Rosso Cinque' },
    type: 'unit',
    unique: true,
    cost: 3,
    power: 3,
    hp: 4,
    arena: 'space',
    aspects: ['aggression', 'heroism'],
    traits: ['fighter', 'rebel', 'vehicle'],
    keywords: [],
    text: 'On Attack: You may deal 2 damage to a damaged unit.',
    printings: [
        { set: 'JTL', number: 151 },
    ],
});
