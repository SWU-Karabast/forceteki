// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 0dee47de370cf623
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '0011262813',
    title: 'Wedge Antilles',
    subtitle: 'Leader of Red Squadron',
    type: 'leader',
    unique: true,
    cost: 5,
    power: 3,
    hp: 6,
    arena: 'ground',
    aspects: ['command', 'heroism'],
    traits: ['pilot', 'rebel'],
    keywords: ['piloting'],
    text: 'Action [Exhaust]: Play a card from your hand using Piloting. It costs 1 resource less.',
    deployBox: 'Attached unit is a leader unit. It gains: “On Attack: The next Pilot card you play this phase costs 1 resource less. (This includes Piloting costs.)”',
    epicAction: 'Epic Action: If you control 5 or more resources, choose one:\nDeploy this leader.\nDeploy this leader as an upgrade on a friendly Vehicle unit without a Pilot on it.',
    printings: [
        { set: 'JTL', number: 8 },
    ],
});
