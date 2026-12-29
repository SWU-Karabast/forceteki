// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 6aa50b293854a794
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '3577961001',
    title: 'Mercenary Gunship',
    translatedTitles: { de: 'Söldner-Kanonenboot', es: 'Cañonera mercenaria', fr: 'Canonnière Mercenaire', it: 'Cannoniera Mercenaria' },
    type: 'unit',
    cost: 2,
    power: 3,
    hp: 2,
    arena: 'space',
    aspects: [],
    traits: ['fighter', 'underworld', 'vehicle'],
    keywords: [],
    text: 'Action [4 resources]: Take control of this unit. Any player may use this ability.',
    printings: [
        { set: 'SHD', number: 256 },
    ],
});
