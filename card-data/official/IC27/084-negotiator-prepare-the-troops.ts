// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 56b62aa4228fc875
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '5865630947',
    title: 'Negotiator',
    subtitle: 'Prepare the Troops',
    translatedTitles: { es: 'Negociador' },
    type: 'unit',
    unique: true,
    cost: 9,
    power: 9,
    hp: 7,
    arena: 'space',
    aspects: ['command', 'heroism'],
    traits: ['capital ship', 'republic', 'vehicle'],
    keywords: ['sentinel'],
    text: 'Sentinel (Enemy units in this arena must attack a Sentinel when they attack you.)\nOn Attack/When Defeated: Resource the top card of your deck. Then, you may return a friendly resource to its owner\'s hand.',
    printings: [
        { set: 'IC27', number: 84 },
    ],
});
