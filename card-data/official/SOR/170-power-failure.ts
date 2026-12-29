// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: d445dd03fa011fa4
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '4323691274',
    title: 'Power Failure',
    translatedTitles: { de: 'Energieausfall', es: 'Corte de energía', fr: 'Panne de Courant', it: 'Guasto all\'Alimentazione' },
    type: 'event',
    cost: 2,
    aspects: ['aggression'],
    traits: ['tactic'],
    keywords: [],
    text: 'Defeat any number of upgrades on a unit.',
    printings: [
        { set: 'SOR', number: 170 },
        { set: 'IC27', number: 135 },
    ],
});
