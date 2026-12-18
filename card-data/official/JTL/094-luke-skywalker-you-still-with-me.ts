// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 0908270793e73bb4
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '5942811090',
    title: 'Luke Skywalker',
    subtitle: 'You Still With Me?',
    type: 'unit',
    unique: true,
    cost: 2,
    power: 3,
    hp: 2,
    arena: 'ground',
    aspects: ['command', 'heroism'],
    traits: ['force', 'pilot', 'rebel'],
    keywords: ['piloting'],
    pilotText: 'Piloting [3 resources Command Heroism] (You may play this as an upgrade on a friendly Vehicle without a Pilot.)\nIf this upgrade would be defeated, you may instead move him to the ground arena as a unit and exhaust him.',
    printings: [
        { set: 'JTL', number: 94 },
    ],
});
