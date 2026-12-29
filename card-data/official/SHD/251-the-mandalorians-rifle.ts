// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 9b728d745403f6a3
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '0754286363',
    title: 'The Mandalorian\'s Rifle',
    translatedTitles: { de: 'Gewehr des Mandalorianers', es: 'Fusil del mandaloriano', fr: 'Le Fusil du Mandalorien', it: 'Fucile del Mandaloriano' },
    type: 'upgrade',
    cost: 3,
    power: 0,
    hp: 0,
    aspects: ['heroism'],
    traits: ['item', 'weapon'],
    keywords: [],
    text: 'Attach to a friendly non-VEHICLE unit.\nWhen Played: If attached unit is The Mandalorian, he captures an exhausted enemy non-leader unit. (Put the captured card facedown under him until he leaves play.)',
    printings: [
        { set: 'SHD', number: 251 },
    ],
});
