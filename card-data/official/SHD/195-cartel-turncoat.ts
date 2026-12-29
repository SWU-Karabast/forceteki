// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 3554ebcae1faf24a
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '9108611319',
    title: 'Cartel Turncoat',
    translatedTitles: { de: 'Kartell-Verräter', es: 'Oportunista del Cártel', fr: 'Transfuge du Cartel', it: 'Voltagabbana del Cartello' },
    type: 'unit',
    cost: 1,
    power: 2,
    hp: 3,
    arena: 'space',
    aspects: ['cunning', 'heroism'],
    traits: ['fighter', 'underworld', 'vehicle'],
    keywords: ['bounty'],
    text: 'Bounty — Draw a card. (When this unit is defeated or captured, your opponent collects its bounty.)',
    printings: [
        { set: 'SHD', number: 195 },
    ],
});
