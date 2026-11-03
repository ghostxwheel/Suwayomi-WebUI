/*
 * Copyright (C) Contributors to the Suwayomi project
 *
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/.
 */

import Box from '@mui/material/Box';
import { useTheme } from '@mui/material/styles';
import type { ReactNode } from 'react';
import { CustomTooltip } from '@/base/components/CustomTooltip.tsx';
import type { CurrentPageSlotProps } from '@/features/reader/overlay/progress-bar/ReaderProgressBar.types.ts';
import { applyStyles } from '@/base/utils/ApplyStyles.ts';
import { getProgressBarPositionInfo } from '@/features/reader/overlay/progress-bar/ReaderProgressBar.utils.tsx';
import { READER_PROGRESS_BAR_POSITION_TO_PLACEMENT } from '@/features/reader/settings/ReaderSettings.constants.tsx';
import { coerceIn } from '@/lib/HelperFunctions.ts';
import { MUIUtil } from '@/lib/mui/MUI.util.ts';

export const ReaderProgressBarCurrentPageSlot = ({
    pageName,
    currentPagesIndex,
    pagesLength,
    isDragging,
    boxProps,
    children,
    progressBarPosition,
}: CurrentPageSlotProps & { children?: ReactNode }) => {
    const { direction } = useTheme();
    const coercedTotalPages = coerceIn(pagesLength - 1, 1);
    const coercedCurrentPagesIndex = coerceIn(currentPagesIndex - 1, 0, coercedTotalPages);
    const { isHorizontal, isVertical } = getProgressBarPositionInfo(progressBarPosition);
    const position = `${(coercedCurrentPagesIndex / coercedTotalPages) * 100}%`;
    const size = `calc(100% / ${coercedTotalPages})`;

    return (
        <CustomTooltip
            title={pageName}
            slotProps={{
                tooltip: { sx: { backgroundColor: 'primary.main', color: 'primary.contrastText' } },
            }}
            placement={READER_PROGRESS_BAR_POSITION_TO_PLACEMENT[progressBarPosition]}
            disableTouchListener
        >
            <Box
                {...boxProps}
                sx={MUIUtil.mergeSx(
                    {
                        position: 'absolute',
                        cursor: isDragging ? 'grabbing' : 'grab',
                        ...applyStyles(isHorizontal, {
                            height: '100%',
                        }),
                        ...applyStyles(isVertical, {
                            width: '100%',
                        }),
                    },
                    boxProps?.sx,
                )}
                // page dependent geometry as inline style to not create a new css rule for every page (see ProgressBarHighlightReadPages)
                // inline styles are not flipped by the rtl stylis plugin, thus, the horizontal side has to be selected manually
                style={{
                    ...(isHorizontal && { [direction === 'rtl' ? 'right' : 'left']: position, width: size }),
                    ...(isVertical && { top: position, height: size }),
                    ...boxProps?.style,
                }}
            >
                {children}
            </Box>
        </CustomTooltip>
    );
};
