// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: be218bea5d1e8d24
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '7642980906',
    title: 'Stolen Landspeeder',
    translatedTitles: { de: 'Geklauter Landspeeder', es: 'Deslizador robado', fr: 'Landspeeder Volé', it: 'Landspeeder Rubato' },
    type: 'unit',
    cost: 1,
    power: 3,
    hp: 2,
    arena: 'ground',
    aspects: ['aggression'],
    traits: ['speeder', 'underworld', 'vehicle'],
    keywords: ['bounty'],
    text: 'When Played: If you played this unit from your hand, an opponent takes control of it.\nBounty — If you own this unit, play it from your discard pile for free and give an Experience token to it.',
    printings: [
        { set: 'SHD', number: 161 },
    ],
});
