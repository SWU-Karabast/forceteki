// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 099a1241cc1af90e
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '4725429312',
    title: 'The Stranger',
    subtitle: 'No Survivors',
    translatedTitles: { de: 'Der Fremde', es: 'El Extraño', fr: 'L\'Étranger', it: 'Sconosciuto' },
    type: 'unit',
    unique: true,
    cost: 5,
    power: 1,
    hp: 7,
    arena: 'ground',
    aspects: ['cunning', 'vigilance', 'villainy'],
    traits: ['force', 'sith'],
    keywords: ['ambush', 'grit'],
    text: 'Ambush\nGrit\nWhile attacking, you may have the defending unit deal combat damage before this unit.',
    printings: [
        { set: 'LAW', number: 86 },
    ],
});
