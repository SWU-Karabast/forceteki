// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: be88c62436795e89
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '5139032378',
    title: 'Vult Skerris\'s Defender',
    subtitle: 'Secret Project',
    translatedTitles: { de: 'Vult Skerris\' Abwehrjäger', es: 'Defensor TIE de Vult Skerris', fr: 'Defender de Vult Skerris', it: 'Defender di Vult Skerris' },
    type: 'unit',
    unique: true,
    cost: 3,
    power: 3,
    hp: 3,
    arena: 'space',
    aspects: ['aggression', 'cunning', 'villainy'],
    traits: ['fighter', 'imperial', 'vehicle'],
    keywords: [],
    text: 'When Played: If you discarded a card from your hand or deck this phase, give a Shield token to this unit.\nOn Attack: You may deal 1 damage to a space unit and exhaust it.',
    printings: [
        { set: 'LAW', number: 76 },
    ],
});
