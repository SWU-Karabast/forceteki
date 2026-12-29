// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 4192a00df19ebba0
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '3245865353',
    title: 'Overcharged Transport',
    translatedTitles: { de: 'Turbogeladener Transporter', es: 'Transporte sobrecargado', fr: 'Transport Surchargé', it: 'Trasporto Sovralimentato' },
    type: 'unit',
    cost: 4,
    power: 4,
    hp: 3,
    arena: 'space',
    aspects: ['aggression'],
    traits: ['transport', 'vehicle'],
    keywords: [],
    text: 'When Played/When Defeated: You may defeat an upgrade attached to a space unit.',
    printings: [
        { set: 'LAW', number: 195 },
    ],
});
