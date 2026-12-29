// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: bab547d405683ab1
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '8679638018',
    title: 'Wanted Insurgents',
    translatedTitles: { de: 'Gesuchte Aufständische', es: 'Insurgentes buscados', fr: 'Insurgés Recherchés', it: 'Rivoluzionari Ricercati' },
    type: 'unit',
    cost: 3,
    power: 4,
    hp: 4,
    arena: 'ground',
    aspects: ['aggression'],
    traits: ['rebel'],
    keywords: ['bounty'],
    text: 'Bounty — Deal 2 damage to a unit. (When this unit is defeated or captured, your opponent collects its bounty.)',
    printings: [
        { set: 'SHD', number: 167 },
    ],
});
