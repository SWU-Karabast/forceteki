// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 1fa64b750f95502f
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '7899641092',
    title: 'IGV-55 Listener',
    translatedTitles: { de: 'IGV-55-Abhörschiff', es: 'Nave espía IGV-55', fr: 'Vaisseau d\'Écoute IGV-55', it: 'IGV-55 da Ascolto' },
    type: 'unit',
    cost: 6,
    power: 5,
    hp: 6,
    arena: 'space',
    aspects: ['vigilance', 'villainy'],
    traits: ['capital ship', 'imperial', 'vehicle'],
    keywords: ['sentinel'],
    text: 'Sentinel (Enemy units in this arena must attack a Sentinel when they attack you.)',
    printings: [
        { set: 'LAW', number: 100 },
    ],
});
