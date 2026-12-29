// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 115441ccbf49b23f
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '3213928129',
    title: 'Clone Combat Squadron',
    translatedTitles: { de: 'Klon-Kampffliegerstaffel', es: 'Escuadrón de combate de clones', fr: 'Escadron de Combat Clone', it: 'Squadriglia da Combattimento Clone' },
    type: 'unit',
    cost: 4,
    power: 3,
    hp: 3,
    arena: 'space',
    aspects: ['command'],
    traits: ['fighter', 'republic', 'vehicle'],
    keywords: [],
    text: 'This unit gets +1/+1 for each other friendly space unit.',
    printings: [
        { set: 'JTL', number: 115 },
    ],
});
