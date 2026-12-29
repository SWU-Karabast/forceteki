// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: abc1d05c74506b59
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '8988732248',
    title: 'Rebel Assault',
    translatedTitles: { de: 'Rebellenangriff', es: 'Ofensiva rebelde', fr: 'Assaut Rebelle', it: 'Assalto Ribelle' },
    type: 'event',
    cost: 1,
    aspects: ['command', 'heroism'],
    traits: ['rebel', 'tactic'],
    keywords: [],
    text: 'Attack with a REBEL unit. It gets +1/+0 for this attack.\nThen, attack with another REBEL unit. It gets +1/+0 for this attack.',
    printings: [
        { set: 'SOR', number: 103 },
    ],
});
