import fs from 'fs';
import os from 'os';
import path from 'path';
import { planImplementationEdits } from '../../../../scripts/cardData/implementationIds';

const implementation = [
    'export default class OshaReluctantDetective extends NonLeaderUnitCard {',
    '    protected override getImplementationId() {',
    '        return {',
    '            id: \'osha#reluctant-detective-id\',',
    '            internalName: \'osha#reluctant-detective\',',
    '        };',
    '    }',
    '}',
    '',
].join('\n');

const spec = [
    'await contextRef.setupTestAsync({ player1: { groundArena: [\'osha#reluctant-detective\'] } });',
    'context.player1.clickCard(context.oshaReluctantDetective);',
    '',
].join('\n');

describe('Giving a replaced mock\'s implementation its official card', function() {
    let root: string;

    function write(file: string, text: string) {
        fs.mkdirSync(path.dirname(path.join(root, file)), { recursive: true });
        fs.writeFileSync(path.join(root, file), text);
    }

    beforeEach(function() {
        root = fs.mkdtempSync(path.join(os.tmpdir(), 'implementation-ids-'));
        write('server/game/cards/10_SKY/units/OshaReluctantDetective.ts', implementation);
        write('test/server/cards/10_SKY/units/OshaReluctantDetective.spec.ts', spec);
        write('test/server/cards/10_SKY/units/Other.spec.ts', 'groundArena: [\'wampa\']\n');
        write('test/scenarios/Setup.spec.ts', 'hand: [\'osha#reluctant-detective\']\n');
        write('test/stateCaptures/render/Board.capture.ts', 'groundArena: [\'osha#reluctant-detective\']\n');
        write('test/stateCaptures/render/board.player1.json', '{ "name": "osha#reluctant-detective" }\n');
        write('test/json/Card/osha.json', '{ "internalName": "osha#reluctant-detective" }\n');
    });

    afterEach(function() {
        fs.rmSync(root, { recursive: true, force: true });
    });

    it('replaces the mock\'s id with the official card\'s, and leaves the rest when the name is the same', function() {
        const { files, todo } = planImplementationEdits(root, [{ mockName: 'osha#reluctant-detective', officialId: '1234567890', officialName: 'osha#reluctant-detective' }]);

        expect([...files.keys()]).toEqual([path.join(root, 'server/game/cards/10_SKY/units/OshaReluctantDetective.ts')]);
        expect([...files.values()][0]).toBe(implementation.replace('\'osha#reluctant-detective-id\'', '\'1234567890\''));
        expect(todo).toEqual([]);
    });

    it('gives the implementation and its specs a new internal name, and lists the renames for a person', function() {
        const { files, todo } = planImplementationEdits(root, [{ mockName: 'osha#reluctant-detective', officialId: '1234567890', officialName: 'osha#eager-detective' }]);

        expect(files.get(path.join(root, 'server/game/cards/10_SKY/units/OshaReluctantDetective.ts'))).toContain('internalName: \'osha#eager-detective\',');
        expect(files.get(path.join(root, 'test/server/cards/10_SKY/units/OshaReluctantDetective.spec.ts'))).toContain('groundArena: [\'osha#eager-detective\']');
        expect(files.has(path.join(root, 'test/server/cards/10_SKY/units/Other.spec.ts'))).toBeFalse();
        expect(todo).toEqual([
            'server/game/cards/10_SKY/units/OshaReluctantDetective.ts: the card is osha#eager-detective now, so rename the class and the file (OshaEagerDetective, say) and its spec\'s',
            'test/server/cards/10_SKY/units/OshaReluctantDetective.spec.ts: rename context.oshaReluctantDetective to context.oshaEagerDetective',
            'test/scenarios/Setup.spec.ts: names osha#reluctant-detective, which is osha#eager-detective now',
            'test/stateCaptures/render/Board.capture.ts: names osha#reluctant-detective, which is osha#eager-detective now',
        ]);
    });
});
