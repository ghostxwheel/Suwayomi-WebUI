/*
 * Copyright (C) Contributors to the Suwayomi project
 *
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/.
 */

import type { BoxProps } from '@mui/material/Box';
import Box from '@mui/material/Box';
import type { IReaderSettings } from '@/features/reader/Reader.types.ts';
import { applyStyles } from '@/base/utils/ApplyStyles.ts';
import { getProgressBarPositionInfo } from '@/features/reader/overlay/progress-bar/ReaderProgressBar.utils.tsx';
import { MUIUtil } from '@/lib/mui/MUI.util.ts';

type ProgressBarHighlightReadPagesProps = Pick<IReaderSettings, 'progressBarPosition'> & {
    currentPagesIndex: number;
    pagesLength: number;
};

/**
 * The read-pages size changes with every page and is passed as inline style, an `sx`/styled value would create a new
 * css rule for every page index/page count combination that never gets removed again (each insertion causes a full
 * style recalculation, which adds up over a long reading session)
 */
export const ProgressBarHighlightReadPages = ({
    currentPagesIndex,
    pagesLength,
    progressBarPosition,
    style,
    ...boxProps
}: BoxProps & ProgressBarHighlightReadPagesProps) => {
    const { isHorizontal, isVertical } = getProgressBarPositionInfo(progressBarPosition);
    const size = `${((currentPagesIndex + 1) / pagesLength) * 100}%`;

    return (
        <Box
            {...boxProps}
            sx={MUIUtil.mergeSx(
                {
                    position: 'absolute',
                    pointerEvents: 'none',
                    ...applyStyles(isHorizontal, {
                        left: 0,
                        height: '100%',
                    }),
                    ...applyStyles(isVertical, {
                        top: 0,
                        width: '100%',
                    }),
                },
                boxProps.sx,
            )}
            style={{
                ...(isHorizontal && { width: size }),
                ...(isVertical && { height: size }),
                ...style,
            }}
        />
    );
};
