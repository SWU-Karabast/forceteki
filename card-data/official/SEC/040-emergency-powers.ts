// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 98305ce17ddc8ee7
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '6782724617',
    title: 'Emergency Powers',
    translatedTitles: { de: 'Notstandsvollmachten', es: 'Poderes especiales', fr: 'Pouvoirs d\'Exception', it: 'Poteri Speciali' },
    type: 'event',
    cost: 1,
    aspects: ['vigilance', 'villainy'],
    traits: ['law'],
    keywords: [],
    text: 'Choose a non-leader unit and pay any number of resources. For each resource paid this way, give an Experience token to the chosen unit.',
    printings: [
        { set: 'SEC', number: 40 },
    ],
});
