// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: c69209bd57b90468
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '9667389021',
    title: 'Millennium Falcon',
    subtitle: 'Ya-Hoo!',
    translatedTitles: { de: 'Millennium Falke', es: 'Halcón Milenario', fr: 'Faucon Millenium' },
    type: 'unit',
    unique: true,
    cost: 4,
    power: 4,
    hp: 4,
    arena: 'space',
    aspects: ['cunning', 'heroism'],
    traits: ['rebel', 'transport', 'vehicle'],
    keywords: [],
    text: 'When Attack Ends: You may pay 1 resource. If you do, return a friendly unit that costs 3 or less to its owner\'s hand. If it\'s returned to your hand, you may play it for free.',
    printings: [
        { set: 'IC27', number: 158 },
    ],
});
