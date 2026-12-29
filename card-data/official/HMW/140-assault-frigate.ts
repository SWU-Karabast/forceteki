// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 7cae85cff0bdb027
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '0864685458',
    title: 'Assault Frigate',
    translatedTitles: { de: 'Angriffsfregatte', es: 'Fragata de asalto', fr: 'Frégate d\'Assaut', it: 'Fregata d\'Assalto' },
    type: 'unit',
    cost: 5,
    power: 2,
    hp: 5,
    arena: 'space',
    aspects: ['command'],
    traits: ['capital ship', 'rebel', 'vehicle'],
    keywords: ['raid'],
    text: 'Raid 4 (This unit gets +4/+0 while attacking.)',
    printings: [
        { set: 'HMW', number: 140 },
    ],
});
