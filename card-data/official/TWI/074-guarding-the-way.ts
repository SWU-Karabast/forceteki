// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: fb60ff9bf3c843de
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '2359136621',
    title: 'Guarding the Way',
    translatedTitles: { de: 'Den Weg bewachen', es: 'Vigilar el camino', fr: 'Gardant la Voie', it: 'Proteggere la Via' },
    type: 'event',
    cost: 2,
    aspects: ['vigilance'],
    traits: ['tactic'],
    keywords: ['sentinel'],
    text: 'Give a unit Sentinel for this phase. (Enemy units in this arena must attack a Sentinel when they attack you.)\nIf you have the initiative, also give that unit +2/+2 for this phase.',
    printings: [
        { set: 'TWI', number: 74 },
    ],
});
