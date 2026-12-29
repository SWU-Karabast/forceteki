// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: e5fa3efbb6d9d24e
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '1332323952',
    title: 'Screeching TIE Fighter',
    translatedTitles: { de: 'Kreischender TIE-Jäger', es: 'Caza TIE estridente', fr: 'Chasseur TIE Strident', it: 'Caccia TIE Stridente' },
    type: 'unit',
    cost: 1,
    power: 2,
    hp: 1,
    arena: 'space',
    aspects: ['cunning', 'villainy'],
    traits: ['fighter', 'imperial', 'vehicle'],
    keywords: [],
    text: 'On Attack: You may choose a ground unit. If you do, it loses its keywords (and can\'t gain keywords) for this phase.',
    printings: [
        { set: 'SEC', number: 185 },
    ],
});
