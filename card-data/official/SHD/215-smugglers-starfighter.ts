// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 215a6502403fc3ee
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '1312599620',
    title: 'Smuggler\'s Starfighter',
    translatedTitles: { de: 'Schmugglerschiff', es: 'Caza estelar de contrabandista', fr: 'Chasseur de Contrebandier', it: 'Astrocaccia dei Contrabbandieri' },
    type: 'unit',
    cost: 3,
    power: 2,
    hp: 2,
    arena: 'space',
    aspects: ['cunning'],
    traits: ['transport', 'underworld', 'vehicle'],
    keywords: ['smuggle'],
    text: 'When Played: If you control another Underworld unit, give an enemy unit –3/–0 for this phase.\nSmuggle [4 resources Cunning] (If this card is a resource, you may play it for its smuggle cost. Replace it with the top card of your deck.)',
    printings: [
        { set: 'SHD', number: 215 },
    ],
});
