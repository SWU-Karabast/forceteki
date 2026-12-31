// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: aa1d879db73226f1
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '9763190770',
    title: 'Major Vonreg',
    subtitle: 'Red Baron',
    type: 'leader',
    unique: true,
    cost: 4,
    power: 2,
    hp: 5,
    arena: 'ground',
    aspects: ['aggression', 'villainy'],
    traits: ['first order', 'pilot'],
    keywords: [],
    text: 'Action [Exhaust]: Play a Vehicle unit from your hand (paying its cost). If you do, give another unit +1/+0 for this phase.',
    deployBox: 'Attached unit is a leader unit. It gains: “On Attack: You may give another unit in this arena +1/+0 for this phase.”',
    epicAction: 'Epic Action: If you control 4 or more resources, choose one:\nDeploy this leader.\nDeploy this leader as an upgrade on a friendly Vehicle unit without a Pilot on it.',
    printings: [
        { set: 'JTL', number: 11 },
    ],
});
