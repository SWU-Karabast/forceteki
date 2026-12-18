import { defineMock } from '../../defineCard';

export default defineMock({
    title: 'Bash',
    type: 'event',
    unique: false,
    cost: 3,
    aspects: ['command'],
    traits: ['tactic'],
    text: 'A friendly unit deals damage equal to its remaining HP to another unit in its arena.',
    printing: { set: 'SKY', number: 139 },
});
