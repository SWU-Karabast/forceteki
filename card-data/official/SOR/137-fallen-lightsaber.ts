// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 13b4079d7396b8f8
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '0160548661',
    title: 'Fallen Lightsaber',
    translatedTitles: { de: 'Lichtschwert des Gefallenen', es: 'Sable de luz de caído', fr: 'Sabre Laser Déchu', it: 'Spada Laser Decaduta' },
    type: 'upgrade',
    cost: 3,
    power: 0,
    hp: 0,
    aspects: ['aggression', 'villainy'],
    traits: ['item', 'lightsaber', 'weapon'],
    keywords: [],
    text: 'Attach to a non-VEHICLE  unit.\nIf attached unit is a FORCE unit, it gains: "On Attack: Deal 1 damage to each ground unit the defending player controls."',
    printings: [
        { set: 'SOR', number: 137 },
    ],
});
