// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 438c56b5824c2bbd
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '4763371184',
    title: 'The Master Codebreaker',
    subtitle: 'High Stakes',
    translatedTitles: { de: 'Der Meister-Codeknacker', es: 'El maestro descifrador', fr: 'Le Maître du Décryptage', it: 'Maestro Apri-Codici' },
    type: 'unit',
    unique: true,
    cost: 2,
    power: 1,
    hp: 4,
    arena: 'ground',
    aspects: ['cunning'],
    traits: ['underworld'],
    keywords: [],
    text: 'The first Gambit card you play each round costs 1 resource less.\nWhen Played: Search the top 8 cards of your deck for a Gambit card, reveal it, and draw it.',
    printings: [
        { set: 'LAW', number: 229 },
    ],
});
