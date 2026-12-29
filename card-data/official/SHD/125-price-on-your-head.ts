// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: fbcecc831946cca4
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '2178538979',
    title: 'Price on Your Head',
    translatedTitles: { de: 'Ein Preis auf deinen Kopf', es: 'Precio a tu cabeza', fr: 'Tête Mise à Prix', it: 'Taglia sulla Testa' },
    type: 'upgrade',
    cost: 2,
    power: 0,
    hp: 0,
    aspects: ['command'],
    traits: ['bounty', 'condition'],
    keywords: ['bounty'],
    text: 'Attached unit gains: “Bounty — Resource the top card of your deck.” (After this unit is defeated or captured, its opponent collects its bounty.)',
    printings: [
        { set: 'SHD', number: 125 },
    ],
});
