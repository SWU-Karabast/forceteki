// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: d168137848d58fc5
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '7012130030',
    title: 'Paladin Training Corvette',
    translatedTitles: { de: 'Paladin-Trainingskorvette', es: 'Corbeta de instrucción clase Paladín', fr: 'Corvette d\'Entraînement Paladin', it: 'Corvetta Paladin da Addestramento' },
    type: 'unit',
    cost: 5,
    power: 3,
    hp: 5,
    arena: 'space',
    aspects: ['command', 'heroism'],
    traits: ['capital ship', 'jedi', 'republic', 'vehicle'],
    keywords: [],
    text: 'When Played: You may give an Experience token to each of up to 3 Force units.',
    printings: [
        { set: 'LOF', number: 99 },
    ],
});
