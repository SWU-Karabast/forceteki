// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 83c96cfaa2dc79da
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '4373011733',
    title: 'Banking Clan Warship',
    translatedTitles: { de: 'Kriegsschiff des Bankenclans', es: 'Nave de guerra del Clan Bancario', fr: 'Vaisseau de Guerre du Clan Bancaire', it: 'Nave da Guerra del Clan Bancario' },
    type: 'unit',
    cost: 6,
    power: 6,
    hp: 5,
    arena: 'space',
    aspects: ['command'],
    traits: ['capital ship', 'separatist', 'vehicle'],
    keywords: ['ambush'],
    text: 'Ambush (When you play this unit, it may attack an enemy unit.)',
    printings: [
        { set: 'HMW', number: 143 },
    ],
});
