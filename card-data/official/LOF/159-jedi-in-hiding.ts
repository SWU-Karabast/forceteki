// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: b603fd0f80be36d0
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '7718974573',
    title: 'Jedi In Hiding',
    translatedTitles: { de: 'Untergetauchter Jedi', es: 'Jedi encubierto', fr: 'Jedi Clandestin', it: 'Jedi Latitante' },
    type: 'unit',
    cost: 3,
    power: 3,
    hp: 3,
    arena: 'ground',
    aspects: ['aggression'],
    traits: ['force', 'jedi'],
    keywords: ['hidden'],
    text: 'Hidden (This unit can\'t be attacked if it was played this phase.)\nWhen Defeated: You may use the Force (lose your Force token). If you do, each opponent discards a card from their hand.',
    printings: [
        { set: 'LOF', number: 159 },
    ],
});
