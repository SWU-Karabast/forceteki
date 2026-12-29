// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 82cc9c55d9a7d661
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '2411656991',
    title: 'Mon Cal Cruiser',
    translatedTitles: { de: 'Mon-Cal-Kreuzer', es: 'Crucero de los Mon Cal', fr: 'Croiseur de Mon Cal', it: 'Incrociatore Mon Cala' },
    type: 'unit',
    cost: 6,
    power: 4,
    hp: 7,
    arena: 'space',
    aspects: ['cunning'],
    traits: ['capital ship', 'rebel', 'vehicle'],
    keywords: [],
    text: 'When Played: Choose one:\nAttack with a unit. It gets +2/+0 for this attack.\nLook at an opponent\'s hand. You may discard a card from it. If you do, they draw a card.',
    printings: [
        { set: 'HMW', number: 232 },
    ],
});
