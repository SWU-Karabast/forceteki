// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: ca5fdf730eaebef0
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '2585003236',
    title: 'Payroll Heist',
    translatedTitles: { de: 'Lohngelder stehlen', es: 'Robo de nóminas', fr: 'Braquage des Salaires', it: 'Furto degli Stipendi' },
    type: 'event',
    cost: 4,
    aspects: ['command'],
    traits: ['plan'],
    keywords: [],
    text: 'For this phase, each friendly unit gains: “On Attack: Create a Credit token.”',
    printings: [
        { set: 'LAW', number: 169 },
    ],
});
