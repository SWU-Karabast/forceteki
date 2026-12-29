// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 3845bd1bf5d897c6
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '0941615068',
    title: 'Fett\'s Firespray',
    subtitle: 'Settling the Score',
    translatedTitles: { de: 'Fetts Firespray', es: 'Firespray de Fett', fr: 'Firespray de Fett', it: 'Firespray di Fett' },
    type: 'unit',
    unique: true,
    cost: 6,
    power: 6,
    hp: 6,
    arena: 'space',
    aspects: ['aggression', 'cunning'],
    traits: ['transport', 'underworld', 'vehicle'],
    keywords: ['ambush'],
    text: 'Friendly units can attack bases while using Ambush.',
    printings: [
        { set: 'HMW', number: 53 },
    ],
});
