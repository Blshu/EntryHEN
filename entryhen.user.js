// ==UserScript==
// @name         EntryHEN - PlayEntry Homebrew Enabler
// @namespace    https://github.com/Blshu/EntryHEN
// @version      1.0.0
// @description  Unlock custom blocks, JS eval, file I/O, HTTP requests, and external .js plugins on PlayEntry.
// @author       Blshu
// @match        https://playentry.org/ws*
// @grant        unsafeWindow
// @run-at       document-idle
// ==/UserScript==

(function () {
    'use strict';

    const win = typeof unsafeWindow !== 'undefined' ? unsafeWindow : window;
    const CORE_URL = 'https://raw.githubusercontent.com/Blshu/EntryHEN/main/entryhen.core.js';

    console.log('[EntryHEN Bootloader] Waiting for Entry workspace...');

    const bootTimer = setInterval(async () => {
        if (win.Entry?.playground?.blockMenu?._categoryData?.length > 0) {
            clearInterval(bootTimer);
            console.log('[EntryHEN Bootloader] Workspace detected! Fetching core payload...');
            try {
                const res = await fetch(`${CORE_URL}?t=${Date.now()}`);
                const code = await res.text();
                win.eval(code);
            } catch (err) {
                console.error('[EntryHEN Bootloader] Failed to load core script:', err);
            }
        }
    }, 500);
})();