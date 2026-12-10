import type { ISerializedMessage } from '../../Interfaces';
import { Contract } from '../utils/Contract';

/** The game log entries a participant has not been sent yet, numbered from the participant's start. */
export interface IParticipantMessageDelta {
    newMessages: ISerializedMessage[];

    /** Where {@link newMessages} begin, in the participant's numbering. */
    messageOffset: number;

    /** How many entries the participant's log has, in the participant's numbering. */
    totalMessages: number;
}

/** Game log entries sent again on request, numbered from the participant's start. */
export interface IParticipantMessageRange {
    messages: ISerializedMessage[];

    /** Where {@link messages} begin, in the participant's numbering. */
    startIndex: number;

    /** How many entries the participant's log has, in the participant's numbering. */
    totalCount: number;
}

/**
 * Where each participant stands in the game log: the first entry they may see (their start) and how much of it they have
 * been sent. Each participant numbers the log from their own start, so their entry 0 is the log's entry at their start,
 * and no entry before it can be sent to them, asked for, or counted.
 *
 * A participant with no recorded start is given the one `defaultStart` returns the first time they are seen. The log is
 * append-only and an undo never rolls it back, so the positions are kept here rather than in the game state.
 */
export class MessageLogPositions {
    private readonly starts = new Map<string, number>();
    private readonly sentUpTo = new Map<string, number>();

    public constructor(
        private readonly log: () => readonly ISerializedMessage[],
        private readonly defaultStart: (participantId: string) => number
    ) {}

    /** Starts the participant's view of the log at `index`, with nothing sent yet. */
    public startAt(participantId: string, index: number): void {
        const length = this.log().length;
        Contract.assertTrue(
            Number.isInteger(index) && index >= 0 && index <= length,
            `A participant's game log must start inside the log (0 to ${length}), got ${index}`
        );

        this.starts.set(participantId, index);
        this.sentUpTo.set(participantId, index);
    }

    /** The entries the participant has not been sent yet. Nothing changes until {@link markSent}. */
    public unsentFor(participantId: string): IParticipantMessageDelta {
        const start = this.startOf(participantId);
        const sent = this.sentUpTo.get(participantId);
        const log = this.log();

        return {
            newMessages: log.slice(sent),
            messageOffset: sent - start,
            totalMessages: log.length - start,
        };
    }

    /** Records that the participant has been sent `delta`, from {@link unsentFor}. */
    public markSent(participantId: string, delta: IParticipantMessageDelta): void {
        this.sentUpTo.set(participantId, this.startOf(participantId) + delta.totalMessages);
    }

    /**
     * The entries from `startIndex` up to `endIndex`, both in the participant's numbering, kept within the participant's
     * log: nothing before their start, and nothing past the end of the log.
     */
    public range(participantId: string, startIndex: number, endIndex: number): IParticipantMessageRange {
        const start = this.startOf(participantId);
        const log = this.log();
        const totalCount = log.length - start;

        const from = Math.max(0, Math.min(startIndex, totalCount));
        const to = Math.max(from, Math.min(endIndex, totalCount));

        return {
            messages: log.slice(start + from, start + to),
            startIndex: from,
            totalCount,
        };
    }

    private startOf(participantId: string): number {
        if (!this.starts.has(participantId)) {
            this.startAt(participantId, this.defaultStart(participantId));
        }
        return this.starts.get(participantId);
    }
}
