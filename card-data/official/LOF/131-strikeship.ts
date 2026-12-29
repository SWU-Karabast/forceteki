// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 47ccb2a5aedd53cd
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '4043787241',
    title: 'Strikeship',
    translatedTitles: { de: 'Angriffsflieger', es: 'Nave de ataque', fr: 'Nef de Foudre', it: 'Caccia Saetta' },
    type: 'unit',
    cost: 2,
    power: 0,
    hp: 3,
    arena: 'space',
    aspects: ['aggression', 'villainy'],
    traits: ['fighter', 'nihil', 'underworld', 'vehicle'],
    keywords: ['overwhelm', 'raid'],
    text: 'Raid 3 (This unit gets +3/+0 while attacking.)\nOverwhelm (When attacking an enemy unit, deal excess damage to the opponent\'s base.)',
    printings: [
        { set: 'LOF', number: 131 },
    ],
});
