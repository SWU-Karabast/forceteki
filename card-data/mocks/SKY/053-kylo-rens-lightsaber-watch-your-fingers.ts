import { defineMock } from '../../defineCard';

export default defineMock({
    title: 'Kylo Ren\'s Lightsaber',
    subtitle: 'Watch Your Fingers',
    type: 'upgrade',
    unique: true,
    cost: 2,
    power: 0,
    hp: 3,
    aspects: ['vigilance', 'villainy'],
    traits: ['item', 'weapon', 'lightsaber'],
    text: 'Attach to a non-Vehicle unit.\nAttached unit gains: "While defending, you may have this unit deal combat damage equal to its remaining HP instead of its power."',
    upgradePower: 0,
    upgradeHp: 3,
    printing: { set: 'SKY', number: 53 },
});
