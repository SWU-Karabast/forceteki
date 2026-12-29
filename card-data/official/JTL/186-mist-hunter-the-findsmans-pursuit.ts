// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 010d9b1ce99eb848
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '7192849828',
    title: 'Mist Hunter',
    subtitle: 'The Findsman\'s Pursuit',
    translatedTitles: { de: 'Nebeljäger', es: 'Cazador de la Niebla' },
    type: 'unit',
    unique: true,
    cost: 3,
    power: 3,
    hp: 4,
    arena: 'space',
    aspects: ['cunning', 'villainy'],
    traits: ['transport', 'underworld', 'vehicle'],
    keywords: [],
    text: 'On Attack: If you played a Bounty Hunter or Pilot card this phase, you may draw a card.',
    printings: [
        { set: 'JTL', number: 186 },
    ],
});
