// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 310bf5733093b7fe
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '8203697919',
    title: 'Partisan U-Wing',
    translatedTitles: { de: 'U-Flügler der Partisanen', es: 'Ala-U partisana', fr: 'U-Wing Partisan', it: 'Ala-U Partigiana' },
    type: 'unit',
    cost: 5,
    power: 3,
    hp: 5,
    arena: 'space',
    aspects: ['command'],
    traits: ['rebel', 'transport', 'vehicle'],
    keywords: [],
    text: 'When Played: If a friendly unit was defeated this phase, create a Credit token.',
    printings: [
        { set: 'LAW', number: 161 },
    ],
});
