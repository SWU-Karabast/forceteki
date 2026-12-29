// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 14394defdc7c97f1
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '4783554451',
    title: 'First Light',
    subtitle: 'Headquarters of the Crimson Dawn',
    translatedTitles: { es: 'Primera Luz' },
    type: 'unit',
    unique: true,
    cost: 7,
    power: 4,
    hp: 7,
    arena: 'space',
    aspects: ['vigilance', 'villainy'],
    traits: ['transport', 'underworld', 'vehicle'],
    keywords: ['grit', 'smuggle'],
    text: 'Grit\nEach other friendly non-leader unit gains Grit.\nSmuggle [7 resources Vigilance Villainy, deal 4 damage to a friendly unit]',
    printings: [
        { set: 'SHD', number: 36 },
    ],
});
