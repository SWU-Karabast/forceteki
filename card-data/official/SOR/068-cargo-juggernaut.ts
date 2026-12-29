// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: ef8038636f517932
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '9459170449',
    title: 'Cargo Juggernaut',
    translatedTitles: { de: 'Juggernaut-Transporter', es: 'Juggernaut de carga', fr: 'Juggernaut de Transport', it: 'Juggernaut da Trasporto' },
    type: 'unit',
    cost: 6,
    power: 4,
    hp: 6,
    arena: 'ground',
    aspects: ['vigilance'],
    traits: ['tank', 'vehicle'],
    keywords: ['shielded'],
    text: 'Shielded (When you play this unit, give a Shield token to it.)\nWhen Played: If you control another Vigilance unit, heal 4 damage from your base.',
    printings: [
        { set: 'SOR', number: 68 },
        { set: 'SHD', number: 66 },
    ],
});
