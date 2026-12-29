// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: a81f430c261a1385
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '7171636330',
    title: 'Chain Code Collector',
    translatedTitles: { de: 'Identifikationscode-Sammler', es: 'Coleccionista de códigos de cadena', fr: 'Collecteur de Codes d\'Identification', it: 'Collettore di Codici a Catena' },
    type: 'unit',
    cost: 4,
    power: 4,
    hp: 2,
    arena: 'ground',
    aspects: ['cunning'],
    traits: ['bounty hunter', 'underworld'],
    keywords: ['ambush', 'bounty'],
    text: 'Ambush (When you play this unit, it may attack an enemy unit.)\nOn Attack: If the defending unit has a Bounty, it gets –4/–0 for this attack.',
    printings: [
        { set: 'SHD', number: 216 },
    ],
});
