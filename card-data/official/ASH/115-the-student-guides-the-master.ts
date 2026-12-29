// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 278262481ae44df5
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '0002611789',
    title: 'The Student Guides the Master',
    translatedTitles: { de: 'Der Schüler leitet den Meister', es: 'El alumno guía al maestro', fr: 'L\'Étudiant Guide le Maître', it: 'È lo Studente a Guidare il Maestro' },
    type: 'event',
    cost: 1,
    aspects: ['command', 'heroism'],
    traits: ['learned'],
    keywords: [],
    text: 'Give a friendly unit +1/+0 for this phase for each other friendly unit with less power than it.',
    printings: [
        { set: 'ASH', number: 115 },
    ],
});
