// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 979ca09e9befd650
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '6032641503',
    title: 'L3-37',
    subtitle: 'Get Out Of My Seat',
    type: 'unit',
    unique: true,
    cost: 3,
    power: 3,
    hp: 3,
    arena: 'ground',
    aspects: ['heroism', 'vigilance'],
    traits: ['droid', 'pilot', 'underworld'],
    keywords: ['piloting'],
    text: 'If this unit would be defeated, you may instead attach her as an upgrade to a friendly Vehicle unit without a Pilot on it. (She\'s no longer a unit. Defeat all upgrades on her and remove all damage from her.)',
    pilotText: 'Piloting [3 resources Vigilance Heroism]',
    printings: [
        { set: 'JTL', number: 49 },
    ],
});
