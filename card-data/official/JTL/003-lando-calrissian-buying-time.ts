// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 2c943751b60631af
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '3658069276',
    title: 'Lando Calrissian',
    subtitle: 'Buying Time',
    type: 'leader',
    unique: true,
    cost: 7,
    power: 5,
    hp: 7,
    arena: 'ground',
    aspects: ['heroism', 'vigilance'],
    traits: ['official', 'pilot', 'rebel'],
    keywords: ['sentinel'],
    text: 'Action [1 resource, Exhaust]: Play a unit from your hand (paying its cost). If you do and you control a ground unit and a space unit, give a Shield token to a unit.',
    deployBox: 'Sentinel\nAttached unit is a leader unit. \nAttached unit gains Sentinel.\nWhen deployed as an upgrade: You may give a Shield token to a unit in a different arena.\n',
    epicAction: 'Epic Action: If you control 7 or more resources, choose one:\nDeploy this leader.\nDeploy this leader as an upgrade on a friendly Vehicle unit without a Pilot on it.',
    printings: [
        { set: 'JTL', number: 3 },
    ],
});
