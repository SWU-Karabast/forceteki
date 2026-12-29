// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: f8bfae88bfc153b8
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '5808675859',
    title: 'Pirate Snub Fighter',
    translatedTitles: { de: 'Piraten-Einmannjäger', es: 'Nave monoplaza pirata', fr: 'Chasseur Snub Pirate', it: 'Caccia Snub Pirata' },
    type: 'unit',
    cost: 2,
    power: 2,
    hp: 3,
    arena: 'space',
    aspects: ['command', 'villainy'],
    traits: ['fighter', 'underworld', 'vehicle'],
    keywords: ['ambush'],
    text: 'Ambush (When you play this unit, it may attack an enemy unit.)',
    printings: [
        { set: 'LAW', number: 135 },
    ],
});
