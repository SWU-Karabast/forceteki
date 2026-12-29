// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 3a604349b42c0ecd
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '2121882819',
    title: 'Senator Chuchi',
    subtitle: 'Voice for the Voiceless',
    translatedTitles: { de: 'Senatorin Chuchi', es: 'Senadora Chuchi', fr: 'Sénatrice Chuchi', it: 'Senatrice Chuchi' },
    type: 'unit',
    unique: true,
    cost: 3,
    power: 2,
    hp: 5,
    arena: 'ground',
    aspects: ['heroism', 'vigilance'],
    traits: ['official', 'republic'],
    keywords: ['restore'],
    text: 'Restore 1 (When this unit attacks, heal 1 damage from your base.)\nOn Attack: Give another friendly Official unit Restore 2 for this phase.',
    printings: [
        { set: 'SEC', number: 45 },
    ],
});
