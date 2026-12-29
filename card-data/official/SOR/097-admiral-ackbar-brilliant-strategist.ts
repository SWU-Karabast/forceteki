// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: ebc29b696987acdf
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '0827076106',
    title: 'Admiral Ackbar',
    subtitle: 'Brilliant Strategist',
    translatedTitles: { es: 'Almirante Ackbar', fr: 'Amiral Ackbar', it: 'Ammiraglio Ackbar' },
    type: 'unit',
    unique: true,
    cost: 3,
    power: 1,
    hp: 4,
    arena: 'ground',
    aspects: ['command', 'heroism'],
    traits: ['official', 'rebel'],
    keywords: ['restore'],
    text: 'Restore 1 (When this unit attacks, heal 1 damage from your base.)\nWhen Played: You may deal damage to a unit equal to the number of units you control in its arena.',
    printings: [
        { set: 'SOR', number: 97 },
    ],
});
