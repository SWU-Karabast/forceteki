// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 148e55aea0081fcd
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '0511138070',
    title: 'Astromech Pilot',
    type: 'unit',
    cost: 1,
    power: 1,
    hp: 3,
    arena: 'ground',
    aspects: ['vigilance'],
    traits: ['droid', 'pilot'],
    keywords: ['piloting'],
    pilotText: 'Piloting [2 resources Vigilance] (You may play this as an upgrade on a friendly Vehicle without a Pilot.)\nWhen played as an upgrade: You may heal 2 damage from a unit.',
    printings: [
        { set: 'JTL', number: 57 },
    ],
});
