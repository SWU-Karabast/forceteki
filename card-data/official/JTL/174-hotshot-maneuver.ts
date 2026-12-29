// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 41873713189e67d0
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '6544277158',
    title: 'Hotshot Maneuver',
    translatedTitles: { de: 'Erstklassiges Manöver', es: 'Maniobra excepcional', fr: 'Manœuvre Remarquable', it: 'Manovra da Fenomeno' },
    type: 'event',
    cost: 1,
    aspects: ['aggression'],
    traits: ['tactic'],
    keywords: [],
    text: 'Choose a friendly unit. For each of its “On Attack” abilities, deal 2 damage to a different enemy unit. Then, attack with the chosen unit.',
    printings: [
        { set: 'JTL', number: 174 },
    ],
});
