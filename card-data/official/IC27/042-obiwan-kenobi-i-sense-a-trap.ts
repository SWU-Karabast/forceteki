// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 82009c60f7e7856e
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '5262885755',
    title: 'Obi-Wan Kenobi',
    subtitle: 'I Sense a Trap',
    type: 'unit',
    unique: true,
    cost: 8,
    power: 5,
    hp: 9,
    arena: 'ground',
    aspects: ['heroism', 'vigilance'],
    traits: ['force', 'jedi', 'republic'],
    keywords: [],
    text: 'When Played: You may choose one:\nPlay a unit that was defeated this phase from your discard pile. It costs 5 resources less.\nChoose a unit that entered play this phase. It gets –5/–5 for this phase.\n',
    printings: [
        { set: 'IC27', number: 42 },
    ],
});
