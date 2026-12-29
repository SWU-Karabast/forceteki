// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 4aa24a1dc6a66bac
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '0705773109',
    title: 'Vader\'s Lightsaber',
    translatedTitles: { de: 'Vaders Lichtschwert', es: 'Sable de luz de Vader', fr: 'Sabre Laser de Vador', it: 'Spada Laser di Vader' },
    type: 'upgrade',
    unique: true,
    cost: 2,
    power: 0,
    hp: 0,
    aspects: ['aggression', 'villainy'],
    traits: ['item', 'lightsaber', 'weapon'],
    keywords: [],
    text: 'Attach to a non-VEHICLE  unit.\nWhen Played: If attached unit is Darth Vader, you may deal 4 damage to a ground unit.',
    printings: [
        { set: 'SOR', number: 136 },
    ],
});
