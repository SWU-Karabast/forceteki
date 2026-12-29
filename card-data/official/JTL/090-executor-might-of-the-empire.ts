// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: de1b24a8fe03ea71
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '2870117979',
    title: 'Executor',
    subtitle: 'Might of the Empire',
    translatedTitles: { de: 'Exekutor', es: 'Ejecutor' },
    type: 'unit',
    unique: true,
    cost: 11,
    power: 12,
    hp: 12,
    arena: 'space',
    aspects: ['command', 'villainy'],
    traits: ['capital ship', 'imperial', 'vehicle'],
    keywords: ['overwhelm'],
    text: 'Overwhelm\nWhen Played/On Attack/When Defeated: Create 3 TIE Fighter tokens.',
    printings: [
        { set: 'JTL', number: 90 },
    ],
});
