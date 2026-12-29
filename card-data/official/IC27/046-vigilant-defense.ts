// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 165810aad59f0f48
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '1949461850',
    title: 'Vigilant Defense',
    translatedTitles: { de: 'Wachsame Verteidigung', es: 'Defensa atenta', fr: 'Défense Vigilante', it: 'Vigilanza Difensiva' },
    type: 'event',
    cost: 4,
    aspects: ['vigilance'],
    traits: ['tactic'],
    keywords: ['sentinel'],
    text: 'Give a friendly unit +0/+3 and Sentinel for this phase.\nHeal 3 damage from a friendly unit or base.\nDefeat an enemy unit with 3 or less remaining HP.',
    printings: [
        { set: 'IC27', number: 46 },
    ],
});
