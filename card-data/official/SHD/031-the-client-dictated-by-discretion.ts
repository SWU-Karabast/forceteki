// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: c1f63d1c828ec56d
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '1090660242',
    title: 'The Client',
    subtitle: 'Dictated by Discretion',
    translatedTitles: { de: 'Der Klient', es: 'El cliente', fr: 'Le Client', it: 'Cliente' },
    type: 'unit',
    unique: true,
    cost: 3,
    power: 2,
    hp: 5,
    arena: 'ground',
    aspects: ['vigilance', 'villainy'],
    traits: ['imperial', 'official'],
    keywords: ['bounty', 'shielded'],
    text: 'Shielded\nAction [Exhaust]: Choose a unit. For this phase, it gains: “Bounty — Heal 5 damage from a base.” (When that unit is defeated or captured, its opponent collects its bounty.)',
    printings: [
        { set: 'SHD', number: 31 },
    ],
});
