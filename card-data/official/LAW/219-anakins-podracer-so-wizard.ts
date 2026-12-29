// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: b9c9f9470bca8106
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '2642298072',
    title: 'Anakin\'s Podracer',
    subtitle: 'So Wizard!',
    translatedTitles: { de: 'Anakins Podrenner', es: 'Vaina de carreras de Anakin', fr: 'Module de Course d\'Anakin', it: 'Sguscio di Anakin' },
    type: 'unit',
    unique: true,
    cost: 3,
    power: 3,
    hp: 2,
    arena: 'ground',
    aspects: ['cunning', 'heroism'],
    traits: ['speeder', 'vehicle'],
    keywords: ['ambush'],
    text: 'Ambush\nWhile attacking, if no other units have attacked this phase, this unit deals combat damage before the defending unit.',
    printings: [
        { set: 'LAW', number: 219 },
    ],
});
