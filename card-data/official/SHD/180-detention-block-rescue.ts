// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 034559159bd1b09c
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '8576088385',
    title: 'Detention Block Rescue',
    translatedTitles: { de: 'Rettung aus dem Inhaftierungsblock', es: 'Rescate en el bloque penal', fr: 'Sauvetage au Bloc de Détention', it: 'Salvataggio nell\'Area di Detenzione' },
    type: 'event',
    cost: 3,
    aspects: ['aggression'],
    traits: ['gambit'],
    keywords: [],
    text: 'Deal 3 damage to a unit. If that unit is guarding any captured cards, deal 6 damage instead.',
    printings: [
        { set: 'SHD', number: 180 },
    ],
});
