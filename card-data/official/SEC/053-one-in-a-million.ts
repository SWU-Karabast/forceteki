// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: f82337b99539543c
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '3612601170',
    title: 'One in a Million',
    translatedTitles: { de: 'Ein Millionentreffer', es: 'Uno entre un millón', fr: 'Droit dans le Mille', it: 'Una su un Milione' },
    type: 'event',
    cost: 1,
    aspects: ['heroism', 'vigilance'],
    traits: ['gambit'],
    keywords: ['plot'],
    text: 'This card can\'t be played from your hand.\nDefeat a unit with power and remaining HP both equal to the number of ready resources you control.\nPlot',
    printings: [
        { set: 'SEC', number: 53 },
    ],
});
