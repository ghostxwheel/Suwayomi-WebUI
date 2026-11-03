/*
 * Copyright (C) Contributors to the Suwayomi project
 *
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/.
 */

/*
 * Phone remote control for the reader.
 *
 * The reader subscribes (Server-Sent Events) to a small relay that is reverse-proxied on the same origin under
 * `/_remote/` (see the suwayomi-remote container). A phone sends commands to the relay; they arrive here and are
 * executed with the same reader controls the keyboard hotkeys use. The reader reports its state (manga, chapter,
 * page, menu visibility) back so the phone can show it.
 *
 * When the relay is not deployed, the EventSource just fails and keeps retrying in the background - harmless.
 */

import { useEffect, useRef } from 'react';
import { ReaderControls } from '@/features/reader/services/ReaderControls.ts';
import { ReaderService } from '@/features/reader/services/ReaderService.ts';
import { ReaderResumeMode } from '@/features/reader/Reader.types.ts';
import {
    getReaderAutoScrollStore,
    getReaderOverlayStore,
    getReaderPagesStore,
    useReaderAutoScrollStore,
    useReaderChaptersStore,
    useReaderOverlayStore,
    useReaderPagesStore,
    useReaderStore,
} from '@/features/reader/stores/ReaderStore.ts';

const REMOTE_BASE_PATH = '/_remote/reader';
const READER_ID_KEY = 'suwayomi-remote-reader-id';

const getReaderId = (): string => {
    try {
        const existing = sessionStorage.getItem(READER_ID_KEY);
        if (existing) {
            return existing;
        }
        const id = Math.random().toString(36).slice(2, 10);
        sessionStorage.setItem(READER_ID_KEY, id);
        return id;
    } catch {
        return Math.random().toString(36).slice(2, 10);
    }
};

const getDeviceName = (): string => {
    const ua = navigator.userAgent;
    if (/iPad/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)) {
        return 'iPad';
    }
    if (/iPhone/.test(ua)) {
        return 'iPhone';
    }
    if (/Android/.test(ua)) {
        return 'Android';
    }
    if (/Windows/.test(ua)) {
        return 'Windows';
    }
    if (/Macintosh/.test(ua)) {
        return 'Mac';
    }
    return 'Browser';
};

type RemoteCommand = { cmd: string; page?: number };

export const ReaderRemoteControl = () => {
    const exitReader = ReaderService.useExit();
    const exitReaderRef = useRef(exitReader);
    exitReaderRef.current = exitReader;

    const readerId = useRef(getReaderId()).current;
    const isConnected = useRef(false);

    const manga = useReaderStore('manga');
    const currentChapter = useReaderChaptersStore('currentChapter');
    const { currentPageIndex, totalPages } = useReaderPagesStore('currentPageIndex', 'totalPages');
    const isMenuVisible = useReaderOverlayStore('isVisible');
    const isAutoScrollActive = useReaderAutoScrollStore((state) => state.isActive);

    const stateRef = useRef<Record<string, unknown>>({});
    stateRef.current = {
        id: readerId,
        device: getDeviceName(),
        mangaId: manga?.id,
        mangaTitle: manga?.title,
        chapterId: currentChapter?.id,
        chapterName: currentChapter?.name,
        page: currentPageIndex + 1,
        totalPages,
        menuVisible: isMenuVisible,
        autoScroll: isAutoScrollActive,
        visible: document.visibilityState === 'visible',
    };

    const reportState = () => {
        if (!isConnected.current) {
            return;
        }
        fetch(`${REMOTE_BASE_PATH}/state`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(stateRef.current),
            keepalive: true,
        }).catch(() => {});
    };

    useEffect(() => {
        const timeout = setTimeout(reportState, 150);
        return () => clearTimeout(timeout);
    }, [
        manga?.id,
        manga?.title,
        currentChapter?.id,
        currentChapter?.name,
        currentPageIndex,
        totalPages,
        isMenuVisible,
        isAutoScrollActive,
    ]);

    useEffect(() => {
        const execute = ({ cmd, page }: RemoteCommand) => {
            switch (cmd) {
                case 'next_page':
                    ReaderControls.openPage('next');
                    break;
                case 'previous_page':
                    ReaderControls.openPage('previous');
                    break;
                case 'next_chapter':
                    ReaderControls.openChapter('next', { resumeMode: ReaderResumeMode.START });
                    break;
                case 'previous_chapter':
                    ReaderControls.openChapter('previous', { resumeMode: ReaderResumeMode.START });
                    break;
                case 'toggle_menu':
                    getReaderOverlayStore().setIsVisible(!getReaderOverlayStore().isVisible);
                    break;
                case 'hide_menu':
                    getReaderOverlayStore().setIsVisible(false);
                    break;
                case 'toggle_auto_scroll':
                    getReaderAutoScrollStore().toggleActive();
                    break;
                case 'go_to_page': {
                    const { totalPages: total } = getReaderPagesStore();
                    if (typeof page === 'number' && page >= 1 && page <= total) {
                        ReaderControls.openPage(page - 1);
                    }
                    break;
                }
                case 'exit':
                    exitReaderRef.current();
                    break;
                case 'ping':
                    break;
                default:
                    return;
            }
            setTimeout(reportState, 300);
        };

        const source = new EventSource(`${REMOTE_BASE_PATH}/events?id=${encodeURIComponent(readerId)}`);
        source.addEventListener('open', () => {
            isConnected.current = true;
            reportState();
        });
        source.addEventListener('error', () => {
            isConnected.current = false;
        });
        source.addEventListener('command', (event) => {
            try {
                execute(JSON.parse((event as MessageEvent<string>).data) as RemoteCommand);
            } catch {
                // ignore malformed commands
            }
        });

        const onVisibilityChange = () => reportState();
        document.addEventListener('visibilitychange', onVisibilityChange);

        return () => {
            document.removeEventListener('visibilitychange', onVisibilityChange);
            source.close();
            if (isConnected.current) {
                isConnected.current = false;
                fetch(`${REMOTE_BASE_PATH}/state`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ id: readerId, closed: true }),
                    keepalive: true,
                }).catch(() => {});
            }
        };
    }, []);

    return null;
};
