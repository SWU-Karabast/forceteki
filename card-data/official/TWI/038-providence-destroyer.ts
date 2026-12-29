// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 3934d09216fd027c
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '6436543702',
    title: 'Providence Destroyer',
    translatedTitles: { de: 'Providence-Zerstörer', es: 'Destructor clase Providencia', fr: 'Destroyer Providence', it: 'Corazzata Providence' },
    type: 'unit',
    cost: 8,
    power: 5,
    hp: 7,
    arena: 'space',
    aspects: ['vigilance', 'villainy'],
    traits: ['capital ship', 'separatist', 'vehicle'],
    keywords: ['exploit'],
    text: 'Exploit 2 (While playing this card, defeat up to 2 units you control. This card costs 2 resources less for each unit defeated this way.)\nOn Attack: Give an enemy space unit –2/–2 for this phase.',
    printings: [
        { set: 'TWI', number: 38 },
    ],
});
