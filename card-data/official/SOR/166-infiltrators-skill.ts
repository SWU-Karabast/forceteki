// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: c6fab1a74f95b81a
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '0797226725',
    title: 'Infiltrator\'s Skill',
    translatedTitles: { de: 'Infiltrationsfertigkeit', es: 'Talento para la infiltración', fr: 'Compétence d\'Infiltrateur', it: 'Abilità da Infiltratore' },
    type: 'upgrade',
    cost: 1,
    power: 0,
    hp: 0,
    aspects: ['aggression'],
    traits: ['learned'],
    keywords: ['saboteur'],
    text: 'Attached unit gains Saboteur. (When this unit attacks, ignore Sentinel and defeat the defender\'s Shields.)',
    printings: [
        { set: 'SOR', number: 166 },
        { set: 'IC27', number: 133 },
    ],
});
