// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 28931d5911d9baa7
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '2292355369',
    title: 'Rebel Propagandist',
    translatedTitles: { de: 'Propagandist der Rebellen', es: 'Propagandista rebelde', fr: 'Propagandiste Rebelle', it: 'Propagandista Ribelle' },
    type: 'unit',
    cost: 3,
    power: 2,
    hp: 4,
    arena: 'ground',
    aspects: ['cunning', 'heroism'],
    traits: ['official', 'rebel'],
    keywords: ['saboteur'],
    text: 'When Played/When Defeated: Give another friendly unit +1/+0 and Saboteur for this phase. (When that unit attacks, ignore Sentinel and defeat the defender\'s Shields.)',
    printings: [
        { set: 'SEC', number: 202 },
    ],
});
