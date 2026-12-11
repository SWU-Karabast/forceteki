import { CardImageFace } from '../../../utils/cardImages/CardImageKeys';
import { CardImageOrientation } from '../../../utils/cardImages/CardImageLabels';
import type { ICardImageSetConfig } from '../../../utils/cardImages/CardImageSetConfig';
import { isLandscapeDoubleLeader } from '../../../utils/cardImages/CardImageSetConfig';
import type { ISwudbPrinting } from './SwudbApi';

/**
 * Which file each of a card's images is stored as. Every source hands over a card the same way: a
 * plain image, plus, for a leader, its other face.
 *
 * | Source         | Plain image                | Leader's other face                      |
 * |----------------|----------------------------|------------------------------------------|
 * | swudb probing  | `NNN.png`                  | `NNN-portrait.png`, else `NNN-back.png`  |
 * | swudb's API    | `frontImagePath`           | `backImagePath`                          |
 * | FFG            | `artFront`                 | `artBack`                                |
 *
 * A card without another face is stored as `NNN`. A leader's other face is stored as `NNN` and its
 * plain image as `NNN-base`, except for a leader whose faces are both landscape (TWI #17), stored as
 * `NNN-base` (plain) and `NNN-base2` (other face). The client's URL builder depends on these names.
 */
export function assignCardFaces<T>(config: ICardImageSetConfig, cardNumber: number, plainImage: T, otherFace: T | null): Map<CardImageFace, T> {
    if (otherFace === null) {
        return new Map([[CardImageFace.Primary, plainImage]]);
    }

    if (isLandscapeDoubleLeader(config, cardNumber)) {
        return new Map([[CardImageFace.Base, plainImage], [CardImageFace.SecondBase, otherFace]]);
    }

    return new Map([[CardImageFace.Base, plainImage], [CardImageFace.Primary, otherFace]]);
}

/** One of a card's images on swudb, as its API describes it. */
export interface ISwudbFaceImage {
    path: string;
    orientation: CardImageOrientation;
}

export interface ISwudbPrintingFaces {
    faces: Map<CardImageFace, ISwudbFaceImage>;

    /**
     * Set when swudb's orientations disagree with the set config about whether the card is a leader
     * with two landscape faces. The files are still named by the config, which the client's URL
     * builder shares, so the config (and the client) may need updating.
     */
    configMismatch?: string;
}

/** The files a card from swudb's API is stored as, with each face's orientation for its labels. */
export function swudbPrintingFaces(config: ICardImageSetConfig, setCode: string, printing: ISwudbPrinting): ISwudbPrintingFaces {
    const front: ISwudbFaceImage = { path: printing.frontImagePath, orientation: orientationOf(printing.isFrontPortrait) };
    const back: ISwudbFaceImage | null = printing.backImagePath
        ? { path: printing.backImagePath, orientation: orientationOf(printing.isBackPortrait) }
        : null;

    const result: ISwudbPrintingFaces = { faces: assignCardFaces(config, printing.number, front, back) };

    const swudbShowsTwoLandscapeFaces = back !== null && !printing.isFrontPortrait && !printing.isBackPortrait;
    const configListsTwoLandscapeFaces = isLandscapeDoubleLeader(config, printing.number);
    if (swudbShowsTwoLandscapeFaces !== configListsTwoLandscapeFaces) {
        result.configMismatch = swudbShowsTwoLandscapeFaces
            ? `${setCode} #${printing.number} (${printing.name}) has two landscape faces on swudb, but CardImageSetConfig doesn't list it as a two-landscape-face leader`
            : `${setCode} #${printing.number} (${printing.name}) is listed in CardImageSetConfig as a two-landscape-face leader, but swudb doesn't show two landscape faces`;
    }

    return result;
}

function orientationOf(isPortrait: boolean): CardImageOrientation {
    return isPortrait ? CardImageOrientation.Portrait : CardImageOrientation.Landscape;
}
