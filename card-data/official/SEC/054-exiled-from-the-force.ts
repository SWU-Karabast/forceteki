// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: ada1e4732b04e5b5
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '9803203270',
    title: 'Exiled from the Force',
    translatedTitles: { de: 'Von der Macht getrennt', es: 'Exilio de la Fuerza', fr: 'Exilé de la Force', it: 'Esiliato dalla Forza' },
    type: 'upgrade',
    cost: 1,
    power: 0,
    hp: 0,
    aspects: ['vigilance'],
    traits: ['condition'],
    keywords: ['grit'],
    text: 'Attached unit loses the Force trait and all abilities except for Grit.\nAttached unit gains Grit.',
    printings: [
        { set: 'SEC', number: 54 },
    ],
});
