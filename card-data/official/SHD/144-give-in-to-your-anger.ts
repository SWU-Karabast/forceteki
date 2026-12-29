// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: c4465214a25983be
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '3012322434',
    title: 'Give In to Your Anger',
    translatedTitles: { de: 'Ergib dich ganz deinem Hass', es: 'Dale salida a tu furia', fr: 'Donne Libre Cours à ta Colère', it: 'Cedi alla Tua Collera' },
    type: 'event',
    cost: 1,
    aspects: ['aggression', 'villainy'],
    traits: ['innate'],
    keywords: [],
    text: 'Deal 1 damage to an enemy unit. Its controller\'s next action this phase must be an attack action with that unit, if able. It must attack a unit, if able.',
    printings: [
        { set: 'SHD', number: 144 },
    ],
});
