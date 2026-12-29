// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: b41c0e73ec6a59d3
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '3445044882',
    title: 'Qui-Gon Jinn\'s Lightsaber',
    translatedTitles: { de: 'Qui-Gon Jinns Lichtschwert', es: 'Sable de luz de Qui-Gon Jinn', fr: 'Sabre Laser de Qui-Gon Jinn', it: 'Spada Laser di Qui-Gon Jinn' },
    type: 'upgrade',
    unique: true,
    cost: 2,
    power: 0,
    hp: 0,
    aspects: ['cunning', 'heroism'],
    traits: ['item', 'lightsaber', 'weapon'],
    keywords: [],
    text: 'Attach to a friendly non-Vehicle unit.\nWhen Played: If attached unit is Qui-Gon Jinn, you may exhaust any number of units with combined cost 6 or less.',
    printings: [
        { set: 'LOF', number: 201 },
    ],
});
