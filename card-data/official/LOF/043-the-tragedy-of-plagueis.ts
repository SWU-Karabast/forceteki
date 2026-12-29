// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: d813f2cba3d3c657
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '9242267986',
    title: 'The Tragedy of Plagueis',
    translatedTitles: { de: 'Die Tragödie von Darth Plagueis', es: 'La tragedia de Plagueis', fr: 'La Tragédie de Plagueis', it: 'Tragica Fine di Plagueis' },
    type: 'event',
    cost: 5,
    aspects: ['vigilance', 'villainy'],
    traits: ['learned'],
    keywords: [],
    text: 'Choose a friendly unit. For this phase, it can\'t be defeated by having no remaining HP.\nAn opponent chooses a unit they control. Defeat that unit.',
    printings: [
        { set: 'LOF', number: 43 },
    ],
});
