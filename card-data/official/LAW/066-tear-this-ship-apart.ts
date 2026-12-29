// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: feb27ca81dd4b344
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '9248785783',
    title: 'Tear This Ship Apart',
    translatedTitles: { de: 'Nehmen Sie das Schiff auseinander', es: 'Registre a fondo esta nave', fr: 'Fouiller de Fond en Comble', it: 'Faccia a Pezzi Questa Nave' },
    type: 'event',
    cost: 7,
    aspects: ['command', 'cunning', 'villainy'],
    traits: ['tactic'],
    keywords: [],
    text: 'Look at all of an opponent\'s resources. You may play 1 of those cards for free. If you do, that opponent resources the top card of their deck.',
    printings: [
        { set: 'LAW', number: 66 },
    ],
});
