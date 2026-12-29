// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 70a89e8d3e2c4f22
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '4883643256',
    title: 'Chancellor Valorum',
    subtitle: 'Civil Servant',
    translatedTitles: { de: 'Kanzler Valorum', es: 'Canciller Valorum', fr: 'Chancelier Valorum', it: 'Cancelliere Valorum' },
    type: 'unit',
    unique: true,
    cost: 5,
    power: 3,
    hp: 7,
    arena: 'ground',
    aspects: ['command'],
    traits: ['official', 'republic'],
    keywords: [],
    text: 'When Attack Ends: If this unit survived, you may disclose Command Command Command (reveal cards from your hand with these aspect icons among them). If you do, resource the top card of your deck.',
    printings: [
        { set: 'SEC', number: 107 },
    ],
});
