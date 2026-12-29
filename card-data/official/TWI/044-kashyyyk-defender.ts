// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 6987fd144ad372ac
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '8552292852',
    title: 'Kashyyyk Defender',
    translatedTitles: { de: 'Verteidiger von Kashyyyk', es: 'Defensor de Kashyyyk', fr: 'Défenseur de Kashyyyk', it: 'Difensore di Kashyyyk' },
    type: 'unit',
    cost: 2,
    power: 0,
    hp: 5,
    arena: 'ground',
    aspects: ['heroism', 'vigilance'],
    traits: ['wookiee'],
    keywords: ['grit'],
    text: 'Grit (This unit gets +1/+0 for each damage on it.)\nWhen Played: Heal up to 2 damage from another unit and deal that much damage to this unit.',
    printings: [
        { set: 'TWI', number: 44 },
    ],
});
