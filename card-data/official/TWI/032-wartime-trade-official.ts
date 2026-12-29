// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 02f8c2e9c3cb58ce
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '0677558416',
    title: 'Wartime Trade Official',
    translatedTitles: { de: 'Handelsvertreter in Kriegszeiten', es: 'Funcionario en tiempos de guerra', fr: 'Responsable Commercial de Guerre', it: 'Ufficiale di Commercio Bellico' },
    type: 'unit',
    cost: 2,
    power: 1,
    hp: 3,
    arena: 'ground',
    aspects: ['vigilance', 'villainy'],
    traits: ['official', 'separatist'],
    keywords: [],
    text: 'When Defeated: Create a Battle Droid token.',
    printings: [
        { set: 'TWI', number: 32 },
    ],
});
