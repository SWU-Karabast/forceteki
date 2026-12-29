// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: df0984a92a7da730
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '0106886067',
    title: 'Vigilant Scouts',
    translatedTitles: { de: 'Wachsame Scouts', es: 'Exploradores atentos', fr: 'Éclaireurs Vigilants', it: 'Esploratori Vigili' },
    type: 'unit',
    cost: 4,
    power: 3,
    hp: 5,
    arena: 'ground',
    aspects: ['vigilance'],
    traits: ['bounty hunter', 'underworld'],
    keywords: ['restore'],
    text: 'Restore 2 (When this unit attacks, heal 2 damage from your base.)',
    printings: [
        { set: 'LAW', number: 120 },
    ],
});
