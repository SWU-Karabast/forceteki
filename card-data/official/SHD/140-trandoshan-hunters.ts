// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 7b5ba717bbc532ae
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '1743599390',
    title: 'Trandoshan Hunters',
    translatedTitles: { de: 'Trandoshanische Jäger', es: 'Cazadores trandoshanos', fr: 'Chasseurs Trandoshans', it: 'Cacciatori Trandoshani' },
    type: 'unit',
    cost: 5,
    power: 6,
    hp: 4,
    arena: 'ground',
    aspects: ['aggression', 'villainy'],
    traits: ['bounty hunter', 'underworld'],
    keywords: ['bounty', 'overwhelm'],
    text: 'Overwhelm (When attacking an enemy unit, deal excess damage to the opponent\'s base.)\nWhen Played: If an enemy unit has a Bounty, give an Experience token to this unit.',
    printings: [
        { set: 'SHD', number: 140 },
    ],
});
