import { defineMock } from '../../defineCard';

export default defineMock({
    title: 'Leia\'s Lightsaber',
    subtitle: 'Finish My Journey',
    type: 'upgrade',
    unique: true,
    cost: 2,
    power: 2,
    hp: 1,
    aspects: ['cunning', 'heroism'],
    traits: ['item', 'weapon', 'lightsaber'],
    text: 'Attach to a non-Vehicle unit.\nWhen Played: If attached unit is Rey or Leia Organa, you may attack with her. During this attack, she deals combat damage before the defending unit.',
    upgradePower: 2,
    upgradeHp: 1,
    printing: { set: 'SKY', number: 219 },
});
