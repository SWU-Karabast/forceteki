// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 01ebe30fc3399b35
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '2715652707',
    title: 'I Had No Choice',
    translatedTitles: { de: 'Ich hatte keine andere Wahl', es: 'No tenía elección', fr: 'Je n\'Avais pas le Choix', it: 'Non Avevo Scelta' },
    type: 'event',
    cost: 7,
    aspects: ['cunning', 'villainy'],
    traits: ['trick'],
    keywords: [],
    text: 'Choose up to 2 non-leader units. An opponent chooses 1 of those units. Return that unit to its owner\'s hand and put the other on the bottom of its owner\'s deck.',
    printings: [
        { set: 'SOR', number: 187 },
    ],
});
