// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 8b638fe59c955bab
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '7013591351',
    title: 'Admiral Trench',
    subtitle: 'Holding the Line',
    translatedTitles: { es: 'Almirante Trench', fr: 'Amiral Trench', it: 'Ammiraglio Trench' },
    type: 'unit',
    unique: true,
    cost: 7,
    power: 5,
    hp: 5,
    arena: 'ground',
    aspects: ['command', 'villainy'],
    traits: ['official', 'separatist'],
    keywords: ['exploit'],
    text: 'Exploit 1\nWhen Played: Return up to 3 units that were defeated this phase from your discard pile to your hand.',
    printings: [
        { set: 'TWI', number: 86 },
    ],
});
