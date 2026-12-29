// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: a1e71bfb5122f0ef
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '7385763727',
    title: 'Techno Union Transport',
    translatedTitles: { de: 'Transporter der Techno-Union', es: 'Transporte de la Tecno Unión', fr: 'Transport du Techno-Syndicat', it: 'Trasporto della Tecno Unione' },
    type: 'unit',
    cost: 5,
    power: 4,
    hp: 6,
    arena: 'space',
    aspects: ['cunning', 'villainy'],
    traits: ['separatist', 'transport', 'vehicle'],
    keywords: ['shielded'],
    text: 'Shielded (When you play this unit, give a Shield token to it.)',
    printings: [
        { set: 'JTL', number: 190 },
    ],
});
