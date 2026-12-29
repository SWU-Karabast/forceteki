// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: f538971ea3239696
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '6610690494',
    title: 'General Grievous',
    subtitle: 'Four-Armed Menace',
    translatedTitles: { fr: 'Général Grievous', it: 'Generale Grievous' },
    type: 'unit',
    unique: true,
    cost: 4,
    power: 4,
    hp: 5,
    arena: 'ground',
    aspects: ['vigilance', 'villainy'],
    traits: ['official', 'separatist'],
    keywords: [],
    text: 'When you play an upgrade on this unit: Choose one that hasn\'t been chosen this phase:\nGive an Experience token to him.\nHeal 3 damage from your base.\nDraw a card.',
    printings: [
        { set: 'IC27', number: 21 },
    ],
});
