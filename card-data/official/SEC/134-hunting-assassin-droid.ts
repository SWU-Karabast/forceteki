// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 5cf883aa1e529482
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '6206647829',
    title: 'Hunting Assassin Droid',
    translatedTitles: { de: 'Attentäterdroide auf der Jagd', es: 'Droide asesino de cacería', fr: 'Droïde Assassin en Chasse', it: 'Droide Assassino Cacciatore' },
    type: 'unit',
    cost: 3,
    power: 3,
    hp: 4,
    arena: 'ground',
    aspects: ['aggression', 'villainy'],
    traits: ['bounty hunter', 'droid', 'underworld'],
    keywords: ['raid'],
    text: 'While an enemy unit is damaged, this unit gains Raid 2. (It gets +2/+0 while attacking.)',
    printings: [
        { set: 'SEC', number: 134 },
    ],
});
