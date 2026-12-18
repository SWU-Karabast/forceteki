import { logger } from '../../../server/logger';

/** The server log's warnings and errors from the moment {@link watchServerLog} is called, kept out of the spec's output. */
export interface IServerLogWatch {
    warnings: jasmine.Spy;
    errors: jasmine.Spy;
}

/**
 * Watches the server log's warnings and errors for the rest of the spec, without printing them: for a spec of which level
 * the server logs something at, as when it refuses what a client sent (a warning, since the client is at fault, and never
 * an error, which is for the server's own faults). Call it just before the action the spec is about.
 */
export function watchServerLog(): IServerLogWatch {
    return {
        warnings: spyOn(logger, 'warn').and.stub(),
        errors: spyOn(logger, 'error').and.stub(),
    };
}
