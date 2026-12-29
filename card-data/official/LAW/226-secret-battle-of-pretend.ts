// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: ec2eca722c8f0a1e
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '6215104649',
    title: 'Secret Battle of Pretend',
    translatedTitles: { de: 'Heimlichen Kampf vortäuschen', es: 'Pelea fingida', fr: 'Fausse Bagarre', it: 'Finta Battaglia' },
    type: 'event',
    cost: 2,
    aspects: ['cunning', 'heroism'],
    traits: ['trick'],
    keywords: [],
    text: 'Exhaust a friendly unit. If you do, for each different aspect it has, exhaust an enemy unit in the same arena.',
    printings: [
        { set: 'LAW', number: 226 },
    ],
});
