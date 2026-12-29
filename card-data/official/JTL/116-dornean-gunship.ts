// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: dc4b923a980da614
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '3622750563',
    title: 'Dornean Gunship',
    translatedTitles: { de: 'Dorneanisches Kanonenboot', es: 'Cañonera dorneana', fr: 'Canonnière Dornéenne', it: 'Cannoniera Dorneana' },
    type: 'unit',
    cost: 5,
    power: 4,
    hp: 6,
    arena: 'space',
    aspects: ['command'],
    traits: ['capital ship', 'rebel', 'vehicle'],
    keywords: [],
    text: 'When Played: Deal indirect damage to a player equal to the number of Vehicle units you control. (That player assigns that much unpreventable damage among their base and units.)',
    printings: [
        { set: 'JTL', number: 116 },
    ],
});
