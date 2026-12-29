// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: e463c0758f990fe8
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '5683908835',
    title: 'Count Dooku',
    subtitle: 'Face of the Confederacy',
    translatedTitles: { es: 'Conde Dooku', fr: 'Comte Dooku', it: 'Conte Dooku' },
    type: 'leader',
    unique: true,
    cost: 7,
    power: 5,
    hp: 9,
    arena: 'ground',
    aspects: ['command', 'villainy'],
    traits: ['force', 'separatist', 'sith'],
    keywords: ['exploit'],
    text: 'Action [Exhaust]: Play a Separatist card from your hand. It gains Exploit 1 for this phase. (You may defeat 1 unit you control. If you do, that card costs 2 resources less.)',
    deployBox: 'Overwhelm (When attacking an enemy unit, deal excess damage to the opponent\'s base.)\nOn Attack: The next Separatist card you play this phase gains Exploit 3.',
    epicAction: 'Epic Action: If you control 7 or more resources, deploy this leader.',
    printings: [
        { set: 'TWI', number: 5 },
    ],
});
