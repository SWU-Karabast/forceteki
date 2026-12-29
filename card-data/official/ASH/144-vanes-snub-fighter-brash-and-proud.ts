// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 90ad10a9ef24df72
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '3024525867',
    title: 'Vane\'s Snub Fighter',
    subtitle: 'Brash and Proud',
    translatedTitles: { de: 'Vanes Einmannjäger', es: 'Caza monoplaza de Vane', fr: 'Mini-chasseur de Vane', it: 'Caccia Snub di Vane' },
    type: 'unit',
    unique: true,
    cost: 3,
    power: 2,
    hp: 4,
    arena: 'space',
    aspects: ['aggression', 'villainy'],
    traits: ['fighter', 'underworld', 'vehicle'],
    keywords: [],
    text: 'When a friendly unit\'s attack ends: If it dealt combat damage to a base, give an Advantage token to this unit.',
    printings: [
        { set: 'ASH', number: 144 },
    ],
});
