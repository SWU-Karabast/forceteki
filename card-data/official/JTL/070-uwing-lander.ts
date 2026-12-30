// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 89edbd417c8bb2db
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '8544209291',
    title: 'U-Wing Lander',
    type: 'unit',
    cost: 5,
    power: 2,
    hp: 2,
    arena: 'space',
    aspects: ['vigilance'],
    traits: ['rebel', 'transport', 'vehicle'],
    keywords: [],
    text: 'When Played: Give 3 Experience tokens to this unit.\nWhen Attack Ends: If this unit survived, you may attach an upgrade on this unit to another eligible friendly Vehicle unit.',
    printings: [
        { set: 'JTL', number: 70 },
    ],
});
