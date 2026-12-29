// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: d1685640151f6ac0
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '8495694166',
    title: 'Jedi Lightsaber',
    translatedTitles: { de: 'Jedi-Lichtschwert', es: 'Sable de luz jedi', fr: 'Sabre Laser Jedi', it: 'Spada Laser Jedi' },
    type: 'upgrade',
    cost: 3,
    power: 0,
    hp: 0,
    aspects: ['heroism', 'vigilance'],
    traits: ['item', 'lightsaber', 'weapon'],
    keywords: [],
    text: 'Attach to a non-Vehicle unit.\nIf attached unit is a Force unit, it gains: “On Attack: Give the defending unit –2/–2 for this phase.”',
    printings: [
        { set: 'SOR', number: 54 },
    ],
});
