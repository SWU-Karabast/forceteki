// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 4f940e72f815a075
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '9368766211',
    title: 'Encircle',
    translatedTitles: { de: 'Umzingeln', es: 'Cercar', fr: 'Encercler', it: 'Accerchiamento' },
    type: 'event',
    cost: 5,
    aspects: ['command'],
    traits: ['tactic'],
    keywords: [],
    text: 'This event costs 1 resource less to play for each friendly unit.\nA friendly unit captures an enemy non-leader unit in the same arena. (Put the captured card facedown under that unit until that unit leaves play.)',
    printings: [
        { set: 'TS26', number: 61 },
    ],
});
