// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: c2e77b3a55033c27
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '1504187296',
    title: 'Hired Slicer',
    translatedTitles: { de: 'Angeheuerter Hacker', es: 'Pirata informático a sueldo', fr: 'Hacker Embauché', it: 'Pirata Informatico su Commissione' },
    type: 'unit',
    cost: 3,
    power: 3,
    hp: 4,
    arena: 'ground',
    aspects: ['cunning'],
    traits: ['fringe'],
    keywords: [],
    text: 'On Attack: Reveal the top 2 cards of a deck. If you do, you may exhaust a unit that shares a Trait with one of those cards. Put those cards on the bottom of that deck in a random order.',
    printings: [
        { set: 'SEC', number: 220 },
    ],
});
