// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 57129e2b30fd032b
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '3688574857',
    title: 'Constructed Lightsaber',
    translatedTitles: { de: 'Selbstgebautes Lichtschwert', es: 'Sable de luz fabricado', fr: 'Sabre Laser Assemblé', it: 'Spada Laser Artigianale' },
    type: 'upgrade',
    cost: 3,
    power: 0,
    hp: 0,
    aspects: [],
    traits: ['item', 'lightsaber', 'weapon'],
    keywords: ['raid', 'restore', 'sentinel'],
    text: 'Attach to a Force unit.\nIf attached unit is a Heroism unit, it gains Restore 2.\nIf attached unit is a Villainy unit, it gains Raid 2.\nIf attached unit is a non-Heroism, non-Villainy unit, it gains Sentinel.',
    printings: [
        { set: 'LOF', number: 261 },
    ],
});
