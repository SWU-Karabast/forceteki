// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 771fbaf6b4fa02a0
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '0616724418',
    title: 'Han Solo',
    subtitle: 'Never Tell Me the Odds',
    type: 'leader',
    unique: true,
    cost: 5,
    power: 3,
    hp: 7,
    arena: 'ground',
    aspects: ['cunning', 'heroism'],
    traits: ['pilot', 'rebel'],
    keywords: [],
    text: 'Action [Exhaust]: Reveal the top card of your deck, then attack with a unit. If the revealed card and that unit have different odd costs, that unit gets +1/+0 for this attack.',
    deployBox: '\nAttached unit is a leader unit.\nWhen deployed as an upgrade: For each friendly unit or upgrade that has an odd cost, ready a resource.\n',
    epicAction: 'Epic Action: If you control 5 or more resources, choose one:\nDeploy this leader.\nDeploy this leader as an upgrade on a friendly Vehicle unit without a Pilot on it.',
    printings: [
        { set: 'JTL', number: 17 },
    ],
});
