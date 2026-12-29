// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 02352b1e68672a4e
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '3487311898',
    title: 'Clan Challengers',
    translatedTitles: { de: 'Clankrieger', es: 'Aspirantes al clan', fr: 'Challengers du Clan', it: 'Sfidanti del Clan' },
    type: 'unit',
    cost: 5,
    power: 3,
    hp: 6,
    arena: 'ground',
    aspects: ['aggression'],
    traits: ['mandalorian', 'trooper'],
    keywords: ['overwhelm', 'raid'],
    text: 'Raid 3 (This unit gets +3/+0 while attacking.)\nWhile this unit is upgraded, it gains Overwhelm. (When attacking an enemy unit, deal excess damage to the opponent\'s base.)',
    printings: [
        { set: 'SHD', number: 169 },
    ],
});
