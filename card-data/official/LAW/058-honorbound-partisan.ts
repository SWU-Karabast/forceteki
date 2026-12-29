// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 36bb38cabdd26318
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '6722304652',
    title: 'Honor-Bound Partisan',
    translatedTitles: { de: 'Ehrenhafter Partisan', es: 'Partisano comprometido', fr: 'Partisan Tenu par l\'Honneur', it: 'Partigiano Onorevole' },
    type: 'unit',
    cost: 2,
    power: 2,
    hp: 2,
    arena: 'ground',
    aspects: ['aggression', 'command'],
    traits: ['rebel', 'twi\'lek'],
    keywords: [],
    text: 'When Played: Deal 1 damage to a base.\nWhen Defeated: The next unit you play this phase costs 1 resource less.',
    printings: [
        { set: 'LAW', number: 58 },
    ],
});
