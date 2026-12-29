// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 3d6205a5b4e206c7
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '7677772050',
    title: 'Separatist Council',
    subtitle: 'Quarrelsome Holdouts',
    translatedTitles: { de: 'Rat der Separatisten', es: 'Consejo Separatista', fr: 'Conseil Séparatiste', it: 'Consiglio Separatista' },
    type: 'unit',
    unique: true,
    cost: 4,
    power: 2,
    hp: 6,
    arena: 'ground',
    aspects: ['command', 'villainy'],
    traits: ['official', 'separatist'],
    keywords: [],
    text: 'When Played/On Attack: Choose one:\nCreate a Battle Droid token.\nGive 2 Experience tokens to a Battle Droid token.',
    printings: [
        { set: 'TS26', number: 49 },
    ],
});
