import { defineMock } from '../../defineCard';

export default defineMock({
    title: 'Adi Gallia',
    subtitle: 'Rise',
    type: 'unit',
    unique: true,
    cost: 5,
    power: 3,
    hp: 6,
    arena: 'ground',
    aspects: ['aggression', 'heroism'],
    traits: ['force', 'jedi', 'republic'],
    keywords: ['raid 3', 'overwhelm'],
    text: 'Raid 3\nOverwhelm\nWhen Played: Give a friendly unit Raid 3 or Overwhelm for this phase.',
    printing: { set: 'SKY', number: 162 },
});
