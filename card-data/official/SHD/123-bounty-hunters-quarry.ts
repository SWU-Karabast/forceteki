// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: f9d6915b151971ae
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '9642863632',
    title: 'Bounty Hunter\'s Quarry',
    translatedTitles: { de: 'Kopfgeldjäger-Beute', es: 'Presa de cazarrecompensas', fr: 'Gibier de Chasseur de Primes', it: 'Preda del Cacciatore di Taglie' },
    type: 'upgrade',
    cost: 1,
    power: 0,
    hp: 0,
    aspects: ['command'],
    traits: ['bounty', 'condition'],
    keywords: ['bounty'],
    text: 'Attached unit gains: “Bounty — Search the top 5 cards of your deck, or 10 cards instead if this unit is Cunning, for a unit that costs 3 or less and play it for free.” (Put the other cards on the bottom of your deck in a random order.)',
    printings: [
        { set: 'SHD', number: 123 },
    ],
});
