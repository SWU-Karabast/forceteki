// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: f0fe8c14c91959bf
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '6757031085',
    title: 'Kimogila Heavy Fighter',
    translatedTitles: { de: 'Schwerer Kimogila-Jäger', es: 'Caza pesado Kimogila', fr: 'Chasseur Lourd Kimogila', it: 'Caccia Pesante Kimogila' },
    type: 'unit',
    cost: 4,
    power: 3,
    hp: 4,
    arena: 'space',
    aspects: ['cunning'],
    traits: ['fighter', 'underworld', 'vehicle'],
    keywords: [],
    text: 'When Played: Deal 3 indirect damage to a player. Exhaust each unit damaged this way. (That player assigns 3 unpreventable damage among their base and units.)',
    printings: [
        { set: 'JTL', number: 222 },
    ],
});
