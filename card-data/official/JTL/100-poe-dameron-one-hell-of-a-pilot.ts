// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: ea7548b18e4c0106
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '8757741946',
    title: 'Poe Dameron',
    subtitle: 'One Hell of a Pilot',
    type: 'unit',
    unique: true,
    cost: 4,
    power: 3,
    hp: 3,
    arena: 'ground',
    aspects: ['command', 'heroism'],
    traits: ['pilot', 'resistance'],
    keywords: ['piloting'],
    text: 'When played as a unit: Create an X-Wing token. You may attach this unit as an upgrade to a friendly Vehicle unit without a Pilot on it.',
    pilotText: 'Piloting [2 resources Command Heroism] (You may play this as an upgrade on a friendly Vehicle without a Pilot.)',
    printings: [
        { set: 'JTL', number: 100 },
    ],
});
