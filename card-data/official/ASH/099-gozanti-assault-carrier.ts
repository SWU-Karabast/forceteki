// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 815aa1732082b02f
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '8244257655',
    title: 'Gozanti Assault Carrier',
    translatedTitles: { de: 'Gozanti-Angriffsträger', es: 'Portacazas de asalto Gozanti', fr: 'Transport d\'Assaut Gozanti', it: 'Incrociatore d\'Assalto Gozanti' },
    type: 'unit',
    cost: 5,
    power: 4,
    hp: 6,
    arena: 'space',
    aspects: ['command', 'villainy'],
    traits: ['capital ship', 'imperial', 'vehicle'],
    keywords: ['sentinel', 'support'],
    text: 'Support (When you play this unit, you may attack with another unit. It gains this unit\'s other abilities for this attack.)\nOn Attack: This unit gains Sentinel for this phase.',
    printings: [
        { set: 'ASH', number: 99 },
    ],
});
