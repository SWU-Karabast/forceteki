// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: f307601e9b6de230
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '7109944284',
    title: 'Luke Skywalker',
    subtitle: 'Jedi Knight',
    type: 'unit',
    unique: true,
    cost: 7,
    power: 6,
    hp: 7,
    arena: 'ground',
    aspects: ['heroism', 'vigilance'],
    traits: ['force', 'jedi', 'rebel'],
    keywords: ['restore'],
    text: 'Restore 3\n\nWhen Played: Give an enemy unit –3/–3 for this phase. If a friendly unit was defeated this phase, give that enemy unit –6/–6 for this phase instead.',
    printings: [
        { set: 'SOR', number: 51 },
    ],
});
