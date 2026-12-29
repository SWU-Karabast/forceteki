// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: fdccda0934d05413
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '8053076603',
    title: 'Mando\'s N-1 Starfighter',
    subtitle: 'Faster than a Fathier',
    translatedTitles: { de: 'Mandos N-1-Sternenjäger', es: 'Caza estelar N–1 de Mando', fr: 'Chasseur N-1 de Mando', it: 'Astrocaccia N-1 di Mando' },
    type: 'unit',
    unique: true,
    cost: 2,
    power: 1,
    hp: 3,
    arena: 'space',
    aspects: ['cunning', 'heroism'],
    traits: ['fighter', 'mandalorian', 'vehicle'],
    keywords: ['support'],
    text: 'Support\nOn Attack: You may exhaust a friendly (non-upgrade) leader. If you do, this unit gets +2/+0 for this attack.',
    printings: [
        { set: 'ASH', number: 203 },
    ],
});
