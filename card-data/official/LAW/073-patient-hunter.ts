// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 46b7359758b83775
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '4874716188',
    title: 'Patient Hunter',
    translatedTitles: { de: 'Geduldiger Jäger', es: 'Cazador paciente', fr: 'Chasseur Patient', it: 'Cacciatore Paziente' },
    type: 'unit',
    cost: 4,
    power: 3,
    hp: 3,
    arena: 'ground',
    aspects: ['command', 'cunning'],
    traits: ['bounty hunter'],
    keywords: [],
    text: 'When the regroup phase starts: You may give an Experience token to a non-leader unit. If you do, that unit can\'t ready during this regroup phase.',
    printings: [
        { set: 'LAW', number: 73 },
    ],
});
