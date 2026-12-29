// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 75ce1a8f0cd2227f
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '1970175552',
    title: 'Vigil',
    subtitle: 'Securing the Future',
    translatedTitles: { es: 'Vigilia' },
    type: 'unit',
    unique: true,
    cost: 7,
    power: 5,
    hp: 9,
    arena: 'space',
    aspects: ['heroism', 'vigilance'],
    traits: ['capital ship', 'resistance', 'vehicle'],
    keywords: ['plot'],
    text: 'If damage would be dealt to another friendly unit, prevent 1 of that damage.\nIf damage would be dealt to this unit by another card, deal that much damage plus 1 instead.\nPlot',
    printings: [
        { set: 'SEC', number: 50 },
    ],
});
