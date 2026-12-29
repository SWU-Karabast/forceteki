// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: e00dcc05a2f5640b
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '3629508713',
    title: 'The Darksaber',
    subtitle: 'Icon of Leadership',
    translatedTitles: { de: 'Das Dunkelschwert', es: 'La Espada Oscura', fr: 'Le Sabre Noir', it: 'Spada Oscura' },
    type: 'upgrade',
    unique: true,
    cost: 4,
    power: 0,
    hp: 0,
    aspects: ['command'],
    traits: ['item', 'mandalorian', 'weapon'],
    keywords: [],
    text: 'Attach to a Cunning non-Vehicle unit.\nAttached unit is a leader unit and gains the Mandalorian trait.\nAttached unit gains: “While you are paying costs, this unit provides its aspect icons.”',
    printings: [
        { set: 'ASH', number: 135 },
    ],
});
