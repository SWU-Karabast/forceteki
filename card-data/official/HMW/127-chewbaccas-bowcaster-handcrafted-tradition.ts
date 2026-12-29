// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 89072a283a1e1da7
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '5609025703',
    title: 'Chewbacca\'s Bowcaster',
    subtitle: 'Handcrafted Tradition',
    translatedTitles: { de: 'Chewbaccas Bogenspanner', es: 'Ballesta de Chewbacca', fr: 'Arbalète de Chewbacca', it: 'Balestra a Dardi di Chewbacca' },
    type: 'upgrade',
    unique: true,
    cost: 3,
    power: 0,
    hp: 0,
    aspects: ['command', 'heroism'],
    traits: ['item', 'weapon'],
    keywords: [],
    text: 'Attach to a non-Vehicle unit.\nWhen Played: If attached unit is Chewbacca, resource the top card of your deck. (It enters play exhausted.)',
    printings: [
        { set: 'HMW', number: 127 },
    ],
});
