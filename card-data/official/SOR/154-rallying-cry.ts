// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 132abb587d849bb8
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '1208707254',
    title: 'Rallying Cry',
    translatedTitles: { de: 'Schlachtruf', es: 'Grito de guerra', fr: 'Cri de Ralliement', it: 'Grido d\'Incoraggiamento' },
    type: 'event',
    cost: 3,
    aspects: ['aggression'],
    traits: ['tactic'],
    keywords: ['raid'],
    text: 'Each friendly unit gains Raid 2 this phase. (They get +2/+0 while attacking.)',
    printings: [
        { set: 'SOR', number: 154 },
    ],
});
