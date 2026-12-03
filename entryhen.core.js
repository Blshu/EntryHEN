(() => {
    if (!window.Entry || !window.Entry.playground?.blockMenu?._categoryData) {
        console.error('[EntryHEN] Entry workspace is not ready yet!');
        return;
    }

    if (window.EntryHEN?.initialized) {
        console.warn('[EntryHEN] Already initialized!');
        return;
    }

    console.log('%c[EntryHEN v1.0.0] Booting Homebrew Environment...', 'color: #00ff88; font-weight: bold; font-size: 14px;');

    const EntryHEN = {
        version: '1.0.0',
        initialized: true,
        plugins: [],
        lastFileContent: '',
        lastFileName: '',
        lastHttpResponse: '',
        lastHttpStatus: 0,

        rebuildMenu(selectCat = 'flow') {
            const bm = Entry.playground.blockMenu;
            bm.deleteRendered?.();
            bm.clearRendered?.();
            bm._threadsMap = {};
            bm._renderedCategories = {};
            bm.setCategoryData(bm._categoryData);
            bm.selectMenu(selectCat, true);
        },

        registerBlock(id, config, category = 'flow') {
            const baseBasic = Entry.block.print || Entry.block.wait_second;
            const baseString = Entry.block.length_of_string || Object.values(Entry.block).find(
                (b) => b?.skeleton === 'basic_string_field' && b?.template
            );
            const base = config.skeleton === 'basic_string_field' ? baseString : baseBasic;

            Entry.block[id] = {
                ...base,
                color: '#1e1e1e',
                outerLine: '#c800ff',
                class: 'hen_homebrew',
                ...config,
                def: config.def || { params: [], type: id },
            };

            if (window.Lang && Lang.Blocks && config.template) {
                Lang.Blocks[id] = config.template;
            }

            const bm = Entry.playground.blockMenu;
            const targetCat = bm._categoryData.find((c) => c.category === category) || bm._categoryData[0];
            if (targetCat && !targetCat.blocks.includes(id)) {
                targetCat.blocks.unshift(id);
            }

            this.rebuildMenu(category);
        },

        loadPluginFile() {
            const input = document.createElement('input');
            input.type = 'file';
            input.accept = '.js,text/javascript';
            input.onchange = async (e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                try {
                    const code = await file.text();
                    new Function('Entry', 'EntryHEN', code)(Entry, window.EntryHEN);
                    window.EntryHEN.plugins.push(file.name);
                    updatePluginListUI();
                    Entry.toast?.success('Plugin Loaded!', `${file.name} injected 🧩`);
                } catch (err) {
                    console.error('[EntryHEN Plugin Error]', err);
                    alert(`Plugin Error (${file.name}):\n${err.message}`);
                }
            };
            input.click();
        },
    };

    window.EntryHEN = EntryHEN;

    // ==========================================
    // 1. Built-in Homebrew Blocks
    // ==========================================

    // [JS Execution]
    EntryHEN.registerBlock('hen_eval_js', {
        outerLine: '#00ff88',
        skeleton: 'basic',
        template: '🔓 Execute JS %1 %2',
        params: [
            { type: 'Block', accept: 'string', defaultType: 'text', params: ['alert("EntryHEN Active!")'] },
            { type: 'Indicator', img: 'block_icon/start_icon_play.svg', size: 11 },
        ],
        def: { params: [{ type: 'text', params: ['alert("EntryHEN Active!")'] }, null], type: 'hen_eval_js' },
        paramsKeyMap: { CODE: 0 },
        func(sprite, script) {
            const code = script.getStringValue('CODE', script);
            try {
                new Function('Entry', 'sprite', code)(Entry, sprite);
            } catch (e) {
                console.error('[EntryHEN Runtime Error]', e);
            }
            return script.callReturn();
        },
    });

    // [Async Local File Picker]
    EntryHEN.registerBlock('hen_prompt_file', {
        outerLine: '#00d4ff',
        skeleton: 'basic',
        template: '📂 Open File Picker (filter: %1) %2',
        params: [
            { type: 'Block', accept: 'string', defaultType: 'text', params: ['.txt,.json,.csv'] },
            { type: 'Indicator', img: 'block_icon/start_icon_play.svg', size: 11 },
        ],
        def: { params: [{ type: 'text', params: ['.txt,.json,.csv'] }, null], type: 'hen_prompt_file' },
        paramsKeyMap: { ACCEPT: 0 },
        func(sprite, script) {
            if (script.fileDone) {
                script.fileDone = false;
                return script.callReturn();
            }
            if (!script.fileWaiting) {
                script.fileWaiting = true;
                const accept = script.getStringValue('ACCEPT', script) || '*/*';
                const input = document.createElement('input');
                input.type = 'file';
                input.accept = accept;
                input.onchange = async (e) => {
                    const file = e.target.files?.[0];
                    EntryHEN.lastFileName = file ? file.name : '';
                    EntryHEN.lastFileContent = file ? await file.text() : '';
                    script.fileWaiting = false;
                    script.fileDone = true;
                };
                input.oncancel = () => {
                    EntryHEN.lastFileName = '';
                    EntryHEN.lastFileContent = '';
                    script.fileWaiting = false;
                    script.fileDone = true;
                };
                input.click();
            }
            return script;
        },
    });

    EntryHEN.registerBlock('hen_file_content', {
        outerLine: '#00d4ff',
        skeleton: 'basic_string_field',
        template: '📄 Loaded File Data',
        params: [],
        paramsKeyMap: {},
        func: () => EntryHEN.lastFileContent ?? '',
    });

    EntryHEN.registerBlock('hen_file_name', {
        outerLine: '#00d4ff',
        skeleton: 'basic_string_field',
        template: '🏷️ Loaded File Name',
        params: [],
        paramsKeyMap: {},
        func: () => EntryHEN.lastFileName ?? '',
    });

    // [Async HTTP Request]
    EntryHEN.registerBlock('hen_http_request', {
        outerLine: '#ff9900',
        skeleton: 'basic',
        template: '🌐 HTTP %1 URL: %2 Body: %3 %4',
        params: [
            {
                type: 'Dropdown',
                options: [['GET', 'GET'], ['POST', 'POST'], ['PUT', 'PUT'], ['DELETE', 'DELETE']],
                value: 'GET',
                fontSize: 11,
                bgColor: '#333333',
                arrowColor: '#ff9900',
            },
            { type: 'Block', accept: 'string', defaultType: 'text', params: ['https://api.github.com/zen'] },
            { type: 'Block', accept: 'string', defaultType: 'text', params: [''] },
            { type: 'Indicator', img: 'block_icon/start_icon_play.svg', size: 11 },
        ],
        def: {
            params: [
                'GET',
                { type: 'text', params: ['https://api.github.com/zen'] },
                { type: 'text', params: [''] },
                null,
            ],
            type: 'hen_http_request',
        },
        paramsKeyMap: { METHOD: 0, URL: 1, BODY: 2 },
        func(sprite, script) {
            if (script.httpDone) {
                script.httpDone = false;
                return script.callReturn();
            }
            if (!script.httpWaiting) {
                script.httpWaiting = true;
                const method = script.getField('METHOD', script) || 'GET';
                const url = script.getStringValue('URL', script);
                const body = script.getStringValue('BODY', script);
                const opts = { method };
                if (method !== 'GET' && method !== 'HEAD' && body) {
                    opts.body = body;
                    opts.headers = { 'Content-Type': 'application/json' };
                }
                fetch(url, opts)
                    .then(async (res) => {
                        EntryHEN.lastHttpStatus = res.status;
                        EntryHEN.lastHttpResponse = await res.text();
                    })
                    .catch((err) => {
                        EntryHEN.lastHttpStatus = -1;
                        EntryHEN.lastHttpResponse = `ERR: ${err.message}`;
                    })
                    .finally(() => {
                        script.httpWaiting = false;
                        script.httpDone = true;
                    });
            }
            return script;
        },
    });

    EntryHEN.registerBlock('hen_http_body', {
        outerLine: '#ff9900',
        skeleton: 'basic_string_field',
        template: '📡 HTTP Response Body',
        params: [],
        paramsKeyMap: {},
        func: () => String(EntryHEN.lastHttpResponse ?? ''),
    });

    EntryHEN.registerBlock('hen_http_status', {
        outerLine: '#ff9900',
        skeleton: 'basic_string_field',
        template: '📊 HTTP Status Code',
        params: [],
        paramsKeyMap: {},
        func: () => String(EntryHEN.lastHttpStatus ?? 0),
    });

    // ==========================================
    // 2. Control Panel UI
    // ==========================================
    document.getElementById('entryhen-ui-root')?.remove();
    const uiRoot = document.createElement('div');
    uiRoot.id = 'entryhen-ui-root';
    uiRoot.innerHTML = `
        <button id="entryhen-toggle-btn" style="
            position: fixed; bottom: 18px; right: 18px; z-index: 99999;
            background: #141414; color: #00ff88; border: 1.5px solid #00ff88;
            border-radius: 8px; padding: 8px 14px; font-family: monospace;
            font-weight: bold; font-size: 13px; cursor: pointer;
            box-shadow: 0 0 12px rgba(0, 255, 136, 0.35);
        ">🔓 EntryHEN v${EntryHEN.version}</button>

        <div id="entryhen-modal" style="
            display: none; position: fixed; bottom: 62px; right: 18px; width: 340px;
            background: #121212; color: #eaeaea; border: 1.5px solid #00ff88;
            border-radius: 10px; padding: 16px; z-index: 99999; font-family: monospace;
            box-shadow: 0 8px 30px rgba(0,0,0,0.75);
        ">
            <div style="display:flex; justify-content:space-between; align-items:center; border-bottom:1px solid #2a2a2a; padding-bottom:8px; margin-bottom:12px;">
                <span style="color:#00ff88; font-weight:bold; font-size:14px;">🔓 EntryHEN Control Panel</span>
                <span style="font-size:11px; color:#888;">by Blshu</span>
            </div>
            <div style="display:flex; flex-direction:column; gap:8px;">
                <button id="ehen-load-plugin" style="background:#261433; color:#d580ff; border:1px solid #c800ff; padding:7px 10px; border-radius:6px; cursor:pointer; text-align:left; font-family:monospace; font-weight:bold;">
                    🧩 Load Custom Block (.js)
                </button>
                <button id="ehen-dump-vars" style="background:#1f1f1f; color:#00d4ff; border:1px solid #00d4ff; padding:6px 10px; border-radius:6px; cursor:pointer; text-align:left; font-family:monospace;">
                    🕵️ Dump All Project Variables
                </button>
                <button id="ehen-export-json" style="background:#1f1f1f; color:#ff9900; border:1px solid #ff9900; padding:6px 10px; border-radius:6px; cursor:pointer; text-align:left; font-family:monospace;">
                    💾 Export Raw Project JSON
                </button>
                <div style="margin-top:4px;">
                    <input id="ehen-quick-js" type="text" placeholder="Quick JS payload..." style="width:100%; box-sizing:border-box; background:#0a0a0a; color:#00ff88; border:1px solid #333; padding:6px; border-radius:4px; font-family:monospace; font-size:12px; margin-bottom:6px;">
                    <button id="ehen-run-js" style="width:100%; background:#00ff88; color:#000; font-weight:bold; border:none; padding:6px; border-radius:4px; cursor:pointer; font-family:monospace;">
                        ⚡ Execute Payload
                    </button>
                </div>
            </div>
            <div id="ehen-plugin-status" style="margin-top:10px; font-size:11px; color:#888; border-top:1px solid #222; padding-top:8px;">
                Loaded Plugins: None
            </div>
        </div>
    `;
    document.body.appendChild(uiRoot);

    const btn = document.getElementById('entryhen-toggle-btn');
    const modal = document.getElementById('entryhen-modal');
    btn.onclick = () => { modal.style.display = modal.style.display === 'none' ? 'block' : 'none'; };
    document.getElementById('ehen-load-plugin').onclick = () => EntryHEN.loadPluginFile();
    document.getElementById('ehen-dump-vars').onclick = () => {
        console.table(Entry.variableContainer?.variables_?.map((v) => ({ name: v.getName(), value: v.getValue(), id: v.getId() })) || []);
        alert('Dumped variables to Console (F12)!');
    };
    document.getElementById('ehen-export-json').onclick = () => {
        const blob = new Blob([JSON.stringify(Entry.exportProject(), null, 2)], { type: 'application/json' });
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = `entryhen_dump_${Date.now()}.json`;
        a.click();
    };
    document.getElementById('ehen-run-js').onclick = () => {
        const code = document.getElementById('ehen-quick-js').value;
        if (!code) return;
        try {
            new Function('Entry', 'EntryHEN', code)(Entry, EntryHEN);
            Entry.toast?.success('Payload Executed!', code);
        } catch (e) {
            alert('Error: ' + e.message);
        }
    };

    function updatePluginListUI() {
        const el = document.getElementById('ehen-plugin-status');
        if (el) el.textContent = `Loaded Plugins (${EntryHEN.plugins.length}): ${EntryHEN.plugins.join(', ')}`;
    }

    Entry.toast?.success(`EntryHEN v${EntryHEN.version} Active!`, 'Homebrew environment unlocked 🔓');
})();