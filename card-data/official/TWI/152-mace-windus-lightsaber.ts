// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 996d0184cca91b87
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '6410481716',
    title: 'Mace Windu\'s Lightsaber',
    translatedTitles: { de: 'Mace Windus Lichtschwert', es: 'Sable de luz de Mace Windu', fr: 'Sabre Laser de Mace Windu', it: 'Spada Laser di Mace Windu' },
    type: 'upgrade',
    unique: true,
    cost: 2,
    power: 0,
    hp: 0,
    aspects: ['aggression', 'heroism'],
    traits: ['item', 'lightsaber', 'weapon'],
    keywords: [],
    text: 'Attach to a non-Vehicle unit.\nWhen Played: If attached unit is Mace Windu, draw 2 cards.',
    printings: [
        { set: 'TWI', number: 152 },
    ],
});
