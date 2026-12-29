// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 8402b9db4a7a8ad1
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '4721657243',
    title: 'Kihraxz Heavy Fighter',
    translatedTitles: { de: 'Schwerer Kihraxz-Jäger', es: 'Caza pesado Kihraxz', fr: 'Chasseur Lourd Kihraxz', it: 'Caccia Pesante Kihraxz' },
    type: 'unit',
    cost: 4,
    power: 3,
    hp: 3,
    arena: 'space',
    aspects: ['command'],
    traits: ['fighter', 'vehicle'],
    keywords: ['overwhelm'],
    text: 'Overwhelm (When attacking an enemy unit, deal excess damage to the opponent\'s base.)\nOn Attack: You may exhaust another friendly unit. If you do, this unit gets +3/+0 for this attack.',
    printings: [
        { set: 'SHD', number: 118 },
    ],
});
