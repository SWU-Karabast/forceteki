// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 842333073235a72a
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '7208848194',
    title: 'Chewbacca',
    subtitle: 'Faithful First Mate',
    type: 'unit',
    unique: true,
    cost: 5,
    power: 5,
    hp: 6,
    arena: 'ground',
    aspects: ['command', 'heroism'],
    traits: ['pilot', 'rebel', 'wookiee'],
    keywords: ['piloting'],
    text: 'This unit can\'t be defeated or returned to hand by enemy card abilities.',
    pilotText: 'Piloting [3 resources Command Heroism] (You may play this as an upgrade on a friendly Vehicle without a Pilot.)\nAttached unit gains: “This unit can\'t be defeated or returned to hand by enemy card abilities.”',
    printings: [
        { set: 'JTL', number: 103 },
    ],
});
