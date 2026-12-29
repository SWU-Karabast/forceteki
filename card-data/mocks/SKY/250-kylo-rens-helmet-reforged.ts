import { defineMock } from '../../defineCard';

export default defineMock({
    title: 'Kylo Ren\'s Helmet',
    subtitle: 'Reforged',
    type: 'upgrade',
    unique: true,
    cost: 1,
    power: 0,
    hp: 2,
    aspects: ['villainy'],
    traits: ['item', 'armor'],
    text: 'Attach to a non-Vehicle unit.\nAction: Play this upgrade from your discard pile (paying its cost) on a unit named Kylo Ren.',
    upgradePower: 0,
    upgradeHp: 2,
    printing: { set: 'SKY', number: 250 },
});
