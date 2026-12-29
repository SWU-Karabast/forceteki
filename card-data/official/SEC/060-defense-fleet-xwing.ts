// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 5f03f982beb04a8a
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '7983965297',
    title: 'Defense Fleet X-Wing',
    translatedTitles: { de: 'X-Flügler der Verteidigungsflotte', es: 'Ala-X de la flota de defensa', fr: 'X-Wing de la Flotte de Défense', it: 'Ala-X della Flotta di Difesa' },
    type: 'unit',
    cost: 3,
    power: 1,
    hp: 4,
    arena: 'space',
    aspects: ['vigilance'],
    traits: ['fighter', 'new republic', 'vehicle'],
    keywords: ['sentinel'],
    text: 'Sentinel (Enemy units in this arena must attack a Sentinel when they attack you.)',
    printings: [
        { set: 'SEC', number: 60 },
    ],
});
