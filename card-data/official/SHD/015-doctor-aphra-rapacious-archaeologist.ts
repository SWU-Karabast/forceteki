// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 9be26deace4bd517
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '0254929700',
    title: 'Doctor Aphra',
    subtitle: 'Rapacious Archaeologist',
    translatedTitles: { de: 'Doktor Aphra', es: 'Doctora Aphra', fr: 'Docteur Aphra', it: 'Dottoressa Aphra' },
    type: 'leader',
    unique: true,
    cost: 5,
    power: 2,
    hp: 5,
    arena: 'ground',
    aspects: ['cunning', 'villainy'],
    traits: ['fringe'],
    keywords: [],
    text: 'When the regroup phase starts: Discard a card from your deck.',
    deployBox: 'While there are 5 or more different costs among cards in your discard pile, this unit gets +3/+0.\nWhen Deployed: Choose 3 cards in your discard pile with different names. If you do, return 1 of them at random to your hand.',
    epicAction: 'Epic Action: If you control 5 or more resources, deploy this leader.',
    printings: [
        { set: 'SHD', number: 15 },
    ],
});
