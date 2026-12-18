import { defineMock } from '../../defineCard';

export default defineMock({
    title: 'The Skywalker Lightsaber',
    subtitle: 'Legacy Ignited',
    type: 'upgrade',
    unique: true,
    cost: 4,
    power: 2,
    hp: 2,
    aspects: ['aggression', 'heroism'],
    traits: ['item', 'weapon', 'lightsaber'],
    text: 'Attach to a non-Vehicle unit.\nWhen Played: You may inherit Jedi (purge a Jedi card from your discard pile). If you do, deal 4 damage to a unit.',
    upgradePower: 2,
    upgradeHp: 2,
    printing: { set: 'SKY', number: 167 },
});
