// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 186bf4bb378cbeb1
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '7456670756',
    title: 'Torpedo Barrage',
    translatedTitles: { de: 'Torpedo-Salve', es: 'Andanada de torpedos', fr: 'Barrage de Torpilles', it: 'Sbarramento di Siluri' },
    type: 'event',
    cost: 3,
    aspects: ['cunning'],
    traits: ['tactic'],
    keywords: [],
    text: 'Deal 5 indirect damage to a player. (They assign 5 unpreventable damage among their base and units.)',
    printings: [
        { set: 'JTL', number: 234 },
    ],
});
