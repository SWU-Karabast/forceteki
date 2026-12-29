// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: d4042e1c95de9954
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '4771692173',
    title: 'Reinforcing Light Cruiser',
    translatedTitles: { de: 'Verstärkender leichter Kreuzer', es: 'Crucero ligero de refuerzo', fr: 'Croiseur Léger en Renfort', it: 'Incrociatore Leggero di Rinforzo' },
    type: 'unit',
    cost: 6,
    power: 5,
    hp: 5,
    arena: 'space',
    aspects: ['vigilance', 'villainy'],
    traits: ['capital ship', 'imperial', 'vehicle'],
    keywords: ['restore'],
    text: 'Restore 1 (When this unit attacks, heal 1 damage from your base.)\nWhen Played: You may exhaust a unit.',
    printings: [
        { set: 'ASH', number: 51 },
    ],
});
