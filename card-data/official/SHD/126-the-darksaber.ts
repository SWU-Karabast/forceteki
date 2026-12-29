// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: a1dd0b5f7806de2c
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '3141660491',
    title: 'The Darksaber',
    translatedTitles: { de: 'Das Dunkelschwert', es: 'La Espada Oscura', fr: 'Le Sabre Noir', it: 'Spada Oscura' },
    type: 'upgrade',
    unique: true,
    cost: 4,
    power: 0,
    hp: 0,
    aspects: ['command'],
    traits: ['item', 'mandalorian', 'weapon'],
    keywords: [],
    text: 'Attach to a non-Vehicle unit.\nWhile playing this upgrade on a Mandalorian unit, ignore its aspect penalty.\nAttached unit gains, “On Attack: Give an Experience token to each other friendly Mandalorian unit.”',
    printings: [
        { set: 'SHD', number: 126 },
    ],
});
