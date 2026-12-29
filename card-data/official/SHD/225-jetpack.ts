// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 027525e328a4ea67
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '6117103324',
    title: 'Jetpack',
    translatedTitles: { es: 'Mochila propulsora', fr: 'Réacteur Dorsal' },
    type: 'upgrade',
    cost: 2,
    power: 0,
    hp: 0,
    aspects: ['cunning'],
    traits: ['armor', 'item'],
    keywords: ['smuggle'],
    text: 'Attach to a non-Vehicle unit.\nWhen Played: Give a Shield token to attached unit. At the start of the regroup phase, defeat that token.\nSmuggle [4 resources Cunning]',
    printings: [
        { set: 'SHD', number: 225 },
    ],
});
