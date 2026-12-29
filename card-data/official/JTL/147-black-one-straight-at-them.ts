// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 61aac74a373ad0e7
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '3389903389',
    title: 'Black One',
    subtitle: 'Straight At Them',
    translatedTitles: { de: 'Schwarz Eins', es: 'Negro Uno', it: 'Nero Uno' },
    type: 'unit',
    unique: true,
    cost: 2,
    power: 2,
    hp: 3,
    arena: 'space',
    aspects: ['aggression', 'heroism'],
    traits: ['fighter', 'resistance', 'vehicle'],
    keywords: [],
    text: 'While this unit is upgraded, it gets +1/+0.\nOn Attack: If you control Poe Dameron (as a unit, upgrade, or leader), you may deal 1 damage to a unit.',
    printings: [
        { set: 'JTL', number: 147 },
    ],
});
