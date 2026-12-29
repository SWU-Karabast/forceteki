// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 40931c54b4bb60f2
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '6720065735',
    title: 'Han Solo',
    subtitle: 'Has His Moments',
    type: 'unit',
    unique: true,
    cost: 5,
    power: 4,
    hp: 5,
    arena: 'ground',
    aspects: ['cunning', 'heroism'],
    traits: ['pilot', 'rebel'],
    keywords: ['ambush', 'piloting'],
    text: 'Ambush',
    pilotText: 'Piloting [2 resources Cunning Heroism]\nWhen played as an upgrade: You may attack with attached unit. If it\'s the Millennium Falcon, it deals its combat damage before the defending unit.',
    printings: [
        { set: 'JTL', number: 203 },
    ],
});
