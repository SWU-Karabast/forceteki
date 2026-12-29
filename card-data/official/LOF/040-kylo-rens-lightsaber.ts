// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 0a58dadd90460c68
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '1637958279',
    title: 'Kylo Ren\'s Lightsaber',
    translatedTitles: { de: 'Kylo Rens Lichtschwert', es: 'Sable de luz de Kylo Ren', fr: 'Sabre Laser de Kylo Ren', it: 'Spada Laser di Kylo Ren' },
    type: 'upgrade',
    unique: true,
    cost: 2,
    power: 0,
    hp: 0,
    aspects: ['vigilance', 'villainy'],
    traits: ['item', 'lightsaber', 'weapon'],
    keywords: [],
    text: 'Attach to a non-Vehicle unit.\nIf attached unit is a Force unit, it gains: “This unit can\'t be exhausted by enemy card abilities.”',
    printings: [
        { set: 'LOF', number: 40 },
    ],
});
