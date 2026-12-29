// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 7a96c5a765c67fb9
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '3896582249',
    title: 'Redemption',
    subtitle: 'Medical Frigate',
    translatedTitles: { es: 'Redención' },
    type: 'unit',
    unique: true,
    cost: 8,
    power: 6,
    hp: 9,
    arena: 'space',
    aspects: ['heroism', 'vigilance'],
    traits: ['capital ship', 'rebel', 'vehicle'],
    keywords: ['sentinel'],
    text: 'Sentinel (Enemy units in this arena must attack a Sentinel when they attack you.)\nWhen Played: Heal up to 8 total damage from any number of units and/or bases. Deal that much damage to this unit.',
    printings: [
        { set: 'SOR', number: 52 },
    ],
});
