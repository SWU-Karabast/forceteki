// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: c4828e40e58529e2
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '1962406139',
    title: 'Fambaa Shield Team',
    translatedTitles: { de: 'Fambaa-Schildteam', es: 'Fambaa con proyector de escudo', fr: 'Fambaa Porteur de Bouclier', it: 'Squadra di Fambaa Schermatori' },
    type: 'unit',
    cost: 7,
    power: 4,
    hp: 7,
    arena: 'ground',
    aspects: ['heroism', 'vigilance'],
    traits: ['creature', 'gungan'],
    keywords: [],
    text: 'When Played: Give a Shield token to each friendly ground unit without a Shield token on it.',
    printings: [
        { set: 'HMW', number: 80 },
    ],
});
