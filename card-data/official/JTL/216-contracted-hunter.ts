// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 7f2e03bc6f559908
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '7489502985',
    title: 'Contracted Hunter',
    translatedTitles: { de: 'Vertragsgebundener Jäger', es: 'Cazador contratado', fr: 'Traqueur sous Contrat', it: 'Cacciatore a Contratto' },
    type: 'unit',
    cost: 3,
    power: 4,
    hp: 4,
    arena: 'ground',
    aspects: ['cunning'],
    traits: ['bounty hunter', 'underworld'],
    keywords: ['ambush'],
    text: 'Ambush (When you play this unit, it may attack an enemy unit.)\nWhen the regroup phase starts: Defeat this unit.',
    printings: [
        { set: 'JTL', number: 216 },
    ],
});
