import { PhaseName, PlayerOptionSetting, SnapshotType } from '../game/core/Constants';
import { SnapshotManager } from '../game/core/snapshot/SnapshotManager';
import { EnumHelpers } from '../game/core/utils/EnumHelpers';
import { CommandRejectedError, CommandRejectionReason, GameCommand, rejectCommandUnless } from './SocketCommands';

/**
 * Refuses, with a `CommandRejectedError`, the arguments of a game command that the game cannot use (`invalidArguments`)
 * or that a client may not send (`notAllowed`), before the game reads them. A command not listed here checks its own
 * arguments, or has none.
 */
export function rejectUnusableGameCommandArguments(command: string, args: unknown[], senderId: string): void {
    switch (command) {
        case GameCommand.RollbackToSnapshot:
            rejectUnusableRollbackSettings(args[0], senderId);
            return;
        case GameCommand.ToggleOptionSetting:
            rejectUnusableOptionSetting(args);
            return;
        default:
            return;
    }
}

/**
 * `rollbackToSnapshot`: a player undoes only their own quick undo, or to the start of a phase, as the client offers. The
 * action and bookmark snapshots are the engine's own (cost-payment recovery, and the engine's test harness). A field the
 * game does not read is ignored (the client's quick undo sends an `actionOffset`).
 */
function rejectUnusableRollbackSettings(settings: unknown, senderId: string): void {
    rejectCommandUnless(settings != null && typeof settings === 'object', CommandRejectionReason.InvalidArguments, 'the snapshot settings are not an object');

    const fields = settings as Record<string, unknown>;
    switch (fields.type) {
        case SnapshotType.Phase:
            rejectCommandUnless(
                typeof fields.phaseName === 'string' && EnumHelpers.isEnumValue(fields.phaseName, PhaseName),
                CommandRejectionReason.InvalidArguments,
                'not a phase'
            );
            rejectUnlessPhaseOffsetInHistory(fields.phaseOffset);
            return;
        case SnapshotType.Quick:
            rejectCommandUnless(typeof fields.playerId === 'string', CommandRejectionReason.InvalidArguments, 'the player id is not a string');
            rejectCommandUnless(fields.playerId === senderId, CommandRejectionReason.NotAllowed, 'the snapshot settings name another player');
            return;
        case SnapshotType.Action:
        case SnapshotType.Manual:
            throw new CommandRejectedError(CommandRejectionReason.NotAllowed, `a client does not roll back to ${fields.type} snapshots`);
        default:
            throw new CommandRejectedError(CommandRejectionReason.InvalidArguments, 'not a snapshot type');
    }
}

/** A phase offset is optional; when given, it is a whole number of phases back (0 or less) within the history the game keeps. */
function rejectUnlessPhaseOffsetInHistory(offset: unknown): void {
    if (offset === undefined) {
        return;
    }

    rejectCommandUnless(
        Number.isInteger(offset) && (offset as number) <= 0 && (offset as number) > -SnapshotManager.SnapshotLimits.get(SnapshotType.Phase),
        CommandRejectionReason.InvalidArguments,
        'the offset is not within the phase snapshots the game keeps'
    );
}

/** `toggleOptionSetting`: one of the options the game has, and whether it is on. */
function rejectUnusableOptionSetting(args: unknown[]): void {
    const [settingName, toggle] = args;
    rejectCommandUnless(args.length === 2, CommandRejectionReason.InvalidArguments, 'expected an option and whether it is on');
    rejectCommandUnless(
        typeof settingName === 'string' && EnumHelpers.isEnumValue(settingName, PlayerOptionSetting),
        CommandRejectionReason.InvalidArguments,
        'not an option setting'
    );
    rejectCommandUnless(typeof toggle === 'boolean', CommandRejectionReason.InvalidArguments, 'the option value is not a boolean');
}
