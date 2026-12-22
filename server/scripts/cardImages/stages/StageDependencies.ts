import { RealHttpClient } from '../../../utils/RealHttpClient';
import { RealScheduler } from '../../../utils/RealScheduler';
import type { CardImagesLog } from '../CardImagesLog';
import type { ICommonCommandLine } from '../CommandLine';
import { FfgClient } from '../sources/FfgClient';
import { SourceHttp } from '../sources/SourceHttp';
import { SwudbClient } from '../sources/SwudbClient';
import { CardImageStoreProvider } from '../storage/CardImageStoreProvider';
import type { ICardImageStore } from '../storage/ICardImageStore';
import { LocalWorkdir } from '../workdir/LocalWorkdir';

/** Hands out the run's store. The real one checks the AWS credentials before the first. */
export interface ICardImageStoreSource {
    getStoreAsync(): Promise<ICardImageStore>;
}

/** What the stages work with. Specs pass fakes: an in-memory store and a fake HTTP client. */
export interface IStageDependencies {
    workdir: LocalWorkdir;
    swudb: SwudbClient;
    ffg: FfgClient;
    stores: ICardImageStoreSource;
}

/** Builds the stages' dependencies for a command line. */
export type StageDependenciesFactory = (commandLine: ICommonCommandLine, log: CardImagesLog) => IStageDependencies;

/** The real dependencies: the network, S3 and the local working folder. */
export const createStageDependencies: StageDependenciesFactory = (commandLine, log) => {
    const http = new SourceHttp(new RealHttpClient(), new RealScheduler());
    return {
        workdir: new LocalWorkdir(commandLine.workdir),
        swudb: new SwudbClient(http),
        ffg: new FfgClient(http),
        stores: new CardImageStoreProvider(commandLine, log),
    };
};
