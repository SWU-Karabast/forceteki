// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 74908e1cfa95e6fb
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '0926549684',
    title: 'Resupply Carrier',
    translatedTitles: { de: 'Versorgungsträgerschiff', es: 'Transporte de abastecimiento', fr: 'Transport Ravitailleur', it: 'Incrociatore da Rifornimento' },
    type: 'unit',
    cost: 6,
    power: 4,
    hp: 5,
    arena: 'space',
    aspects: ['command'],
    traits: ['capital ship', 'imperial', 'vehicle'],
    keywords: [],
    text: 'When Played: You may resource the top card of your deck.',
    printings: [
        { set: 'JTL', number: 119 },
        { set: 'IC27', number: 92 },
    ],
});
