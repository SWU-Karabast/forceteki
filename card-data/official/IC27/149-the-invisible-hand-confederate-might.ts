// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: d25b37bd58be6147
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '9343717289',
    title: 'The Invisible Hand',
    subtitle: 'Confederate Might',
    translatedTitles: { de: 'Unsichtbare Hand', es: 'Mano Invisible', fr: 'La Main Invisible', it: 'Invisible Hand' },
    type: 'unit',
    unique: true,
    cost: 10,
    power: 9,
    hp: 9,
    arena: 'space',
    aspects: ['cunning', 'villainy'],
    traits: ['capital ship', 'separatist', 'vehicle'],
    keywords: [],
    text: 'When Played/When Defeated: The next card you play this phase costs 9 resources less.',
    printings: [
        { set: 'IC27', number: 149 },
    ],
});
