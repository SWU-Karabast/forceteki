// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: e19fd0781c705cb0
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '2283726359',
    title: 'BB-8',
    subtitle: 'Happy Beeps',
    type: 'unit',
    unique: true,
    cost: 1,
    power: 1,
    hp: 4,
    arena: 'ground',
    aspects: ['aggression', 'heroism'],
    traits: ['droid', 'pilot', 'resistance'],
    keywords: ['piloting'],
    pilotText: 'Piloting [1 resource Aggression Heroism] (You may play this as an upgrade on a friendly Vehicle without a Pilot.)\nWhen played as an upgrade: You may pay 2 resources. If you do, ready a Resistance unit.',
    printings: [
        { set: 'JTL', number: 145 },
    ],
});
