// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 2a241f9231097e92
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '4954007620',
    title: 'Millennium Falcon',
    subtitle: 'Dodging Patrols',
    translatedTitles: { de: 'Millennium Falke', es: 'Halcón Milenario', fr: 'Faucon Millenium' },
    type: 'unit',
    unique: true,
    cost: 3,
    power: 2,
    hp: 5,
    arena: 'space',
    aspects: ['command', 'cunning', 'heroism'],
    traits: ['rebel', 'transport', 'vehicle'],
    keywords: [],
    text: 'On Attack: You may give a space unit –2/–0 for this phase. You may give a ground unit +2/+0 for this phase.',
    printings: [
        { set: 'LAW', number: 68 },
    ],
});
