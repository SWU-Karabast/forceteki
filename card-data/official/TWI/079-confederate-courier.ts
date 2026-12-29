// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 8da70fb36ffc83a6
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '3680942691',
    title: 'Confederate Courier',
    translatedTitles: { de: 'Kurierschiff der Konföderation', es: 'Mensajero de la Confederación', fr: 'Messager Confédéré', it: 'Corriere Confederato' },
    type: 'unit',
    cost: 2,
    power: 2,
    hp: 1,
    arena: 'space',
    aspects: ['command', 'villainy'],
    traits: ['fighter', 'separatist', 'vehicle'],
    keywords: [],
    text: 'When Defeated: Create a Battle Droid token.',
    printings: [
        { set: 'TWI', number: 79 },
    ],
});
