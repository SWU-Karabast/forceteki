// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 95dbc2aba07dad0c
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '8297630396',
    title: 'Shoot First',
    translatedTitles: { de: 'Als Erstes schießen', es: 'Disparar primero', fr: 'Tirer en Premier', it: 'Sparare per Primo' },
    type: 'event',
    cost: 1,
    aspects: ['cunning'],
    traits: ['trick'],
    keywords: [],
    text: 'Attack with a unit. It gets +1/+0 for this attack and deals its combat damage before the defending unit. (If the defending unit is defeated, it deals no combat damage.)',
    printings: [
        { set: 'SOR', number: 217 },
        { set: 'IC27', number: 175 },
    ],
});
