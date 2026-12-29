// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 2b772559b98628d1
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '4234231959',
    title: 'Confidence in Victory',
    translatedTitles: { de: 'Vertrauen in den Sieg', es: 'Confiar en la victoria', fr: 'Confiant en la Victoire', it: 'Verso la Vittoria' },
    type: 'event',
    cost: 10,
    aspects: ['aggression', 'villainy'],
    traits: ['gambit'],
    keywords: [],
    text: 'Play only as your first action in the action phase.\nChoose an arena. At the start of the regroup phase, if you are the only player who controls units in that arena, you win the game.',
    printings: [
        { set: 'SEC', number: 145 },
    ],
});
