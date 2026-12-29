// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 4e5ce6dc16605163
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '0398102006',
    title: 'The Invisible Hand',
    subtitle: 'Imposing Flagship',
    translatedTitles: { de: 'Unsichtbare Hand', es: 'Mano Invisible', fr: 'La Main Invisible', it: 'Invisible Hand' },
    type: 'unit',
    unique: true,
    cost: 8,
    power: 4,
    hp: 7,
    arena: 'space',
    aspects: ['villainy'],
    traits: ['capital ship', 'separatist', 'vehicle'],
    keywords: [],
    text: 'When Played: Create 4 Battle Droid tokens.\nOn Attack: Exhaust any number of friendly Separatist units. Deal 1 damage to the defending player\'s base for each unit exhausted this way.',
    printings: [
        { set: 'TWI', number: 234 },
    ],
});
