// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: fd25e7f412822b56
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '8201333805',
    title: 'Squadron of Vultures',
    translatedTitles: { de: 'Vulture-Staffel', es: 'Escuadrón de Buitres', fr: 'Escadron de Vultures', it: 'Squadriglia di Vulture' },
    type: 'unit',
    cost: 6,
    power: 5,
    hp: 4,
    arena: 'space',
    aspects: ['aggression', 'villainy'],
    traits: ['droid', 'fighter', 'separatist', 'vehicle'],
    keywords: ['exploit'],
    text: 'Exploit 3 (While playing this card, defeat up to 3 units you control. This card costs 2 resources less for each unit defeated this way.)',
    printings: [
        { set: 'TWI', number: 136 },
    ],
});
