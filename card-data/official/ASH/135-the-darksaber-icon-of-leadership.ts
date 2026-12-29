// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: db4898f5f69933ab
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '3629508713',
    title: 'The Darksaber',
    subtitle: 'Icon of Leadership',
    type: 'upgrade',
    unique: true,
    cost: 4,
    power: 4,
    hp: 2,
    aspects: ['command'],
    traits: ['item', 'mandalorian', 'weapon'],
    keywords: [],
    text: 'Attach to a <uq> non-Vehicle unit.\nAttached unit is a leader unit and gains the Mandalorian trait.\nAttached unit gains: “While you are paying costs, this unit provides its aspect icons.”',
    printings: [
        { set: 'ASH', number: 135 },
    ],
});
