// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 51db45f5fe858740
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '2613847155',
    title: 'Choose Your Path',
    translatedTitles: { de: 'Wähle deinen Pfad', es: 'Elige tu camino', fr: 'Choisis ton Chemin', it: 'Scegli il Tuo Percorso' },
    type: 'event',
    cost: 2,
    aspects: ['heroism'],
    traits: ['force', 'mandalorian'],
    keywords: [],
    text: 'Choose one:\nIf you control a Force unit, heal 5 damage from your base.\nIf you control a Mandalorian unit, create a Mandalorian token and give an Advantage token to it.',
    printings: [
        { set: 'ASH', number: 257 },
    ],
});
