// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: b6cd0ead0982fc00
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '2919204327',
    title: 'Naboo Royal Starship',
    subtitle: 'Fit For A Queen',
    translatedTitles: { de: 'Königliches Raumschiff von Naboo', es: 'Astronave real de Naboo', fr: 'Nef Royale Naboo', it: 'Astronave Reale di Naboo' },
    type: 'unit',
    unique: true,
    cost: 4,
    power: 2,
    hp: 5,
    arena: 'space',
    aspects: ['command', 'heroism'],
    traits: ['naboo', 'transport', 'vehicle'],
    keywords: ['overwhelm', 'plot', 'raid'],
    text: 'Each friendly leader unit gains Raid 2 and Overwhelm.\nPlot (When you deploy a leader, you may play this card from your resources, paying its cost. Replace it with the top card of your deck.)',
    printings: [
        { set: 'SEC', number: 99 },
    ],
});
