// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: e124c7eeb1d997c1
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '7243187516',
    title: 'Luthen\'s Haulcraft',
    subtitle: 'Countermeasures Armed',
    translatedTitles: { de: 'Luthens Frachtschiff', es: 'Remolcadora de Luthen', fr: 'Transport de Luthen', it: 'Nave Trasporto di Luthen' },
    type: 'unit',
    unique: true,
    cost: 5,
    power: 5,
    hp: 3,
    arena: 'space',
    aspects: ['aggression', 'heroism'],
    traits: ['rebel', 'transport', 'vehicle'],
    keywords: [],
    text: 'When Defeated: You may choose an opponent and disclose Aggression Aggression Heroism (reveal cards from your hand with these aspect icons among them). If you do, that opponent discards 2 cards from their hand.',
    printings: [
        { set: 'SEC', number: 153 },
    ],
});
