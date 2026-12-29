// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 9dedd10d86871e1c
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '5334583399',
    title: 'Leia\'s Disguise',
    translatedTitles: { de: 'Leias Verkleidung', es: 'Disfraz de Leia', fr: 'Déguisement de Leia', it: 'Travestimento di Leia' },
    type: 'upgrade',
    unique: true,
    cost: 2,
    power: 0,
    hp: 0,
    aspects: ['heroism', 'vigilance'],
    traits: ['armor', 'item'],
    keywords: [],
    text: 'Attach to a non-Vehicle unit.\nAttached unit gains the Underworld trait.\nWhen Played: If attached unit is Leia Organa, give a Shield token to a friendly unit.',
    printings: [
        { set: 'LAW', number: 111 },
    ],
});
