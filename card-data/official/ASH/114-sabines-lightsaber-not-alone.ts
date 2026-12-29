// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: f4cc29771bbdcdb4
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '3331025130',
    title: 'Sabine\'s Lightsaber',
    subtitle: 'Not Alone',
    translatedTitles: { de: 'Sabines Lichtschwert', es: 'Sable de luz de Sabine', fr: 'Sabre Laser de Sabine', it: 'Spada Laser di Sabine' },
    type: 'upgrade',
    unique: true,
    cost: 2,
    power: 0,
    hp: 0,
    aspects: ['command', 'heroism'],
    traits: ['item', 'lightsaber', 'weapon'],
    keywords: ['restore'],
    text: 'Attach to a non-Vehicle unit.\nIf attached unit is Sabine Wren or a Force unit, it gains Restore 2.',
    printings: [
        { set: 'ASH', number: 114 },
    ],
});
