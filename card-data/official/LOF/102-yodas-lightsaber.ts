// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 8ce33b448123030c
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '5800386133',
    title: 'Yoda\'s Lightsaber',
    translatedTitles: { de: 'Yodas Lichtschwert', es: 'Sable de luz de Yoda', fr: 'Sabre Laser de Yoda', it: 'Spada Laser di Yoda' },
    type: 'upgrade',
    unique: true,
    cost: 2,
    power: 0,
    hp: 0,
    aspects: ['command', 'heroism'],
    traits: ['item', 'lightsaber', 'weapon'],
    keywords: [],
    text: 'Attach to a non-Vehicle unit.\nWhen Played: You may use the Force (lose your Force token). If you do, heal 3 damage from a base.',
    printings: [
        { set: 'LOF', number: 102 },
    ],
});
