// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 523f66ad84693d21
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '3933327047',
    title: 'Double-Cross',
    translatedTitles: { de: 'Doppeltes Spiel', es: 'Jugar a dos bandas', fr: 'Double Jeu', it: 'Doppio Gioco' },
    type: 'event',
    cost: 6,
    aspects: ['command'],
    traits: ['trick'],
    keywords: [],
    text: 'Choose a friendly non-leader unit and an enemy non-leader unit. Exchange control of those units. The player who takes control of the lower-cost unit creates Credit tokens equal to the difference between those units\' costs.',
    printings: [
        { set: 'LAW', number: 170 },
    ],
});
