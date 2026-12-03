# 🔓 EntryHEN

**Homebrew ENabler for Entry** — A lightweight runtime injector & custom block framework for the web version of [Entry](https://playentry.org).

> *"Break out of the sandbox. Inject custom blocks, run arbitrary JS, read local files, make HTTP requests, and hot-load `.js` plugins directly inside the Entry workspace."*

---

## ✨ Features

* **🔓 Arbitrary JS Execution:** Run raw JavaScript directly inside the browser context (`window`, `Entry`, `sprite`) bypassing standard block limits.
* **📂 Async Local File I/O:** Prompt native file pickers and read local `.txt`, `.json`, or `.csv` files synchronously inside Entry script threads.
* **🌐 HTTP Networking (`fetch`):** Perform `GET`, `POST`, `PUT`, and `DELETE` requests to external APIs and retrieve response bodies and status codes.
* **🧩 Hot-Swappable `.js` Plugins:** Load external JavaScript custom block plugins on the fly via `EntryHEN.registerBlock()`.
* **🛠️ In-App Control Panel:** Built-in floating UI (`🔓 EntryHEN`) to load plugins, dump all project variables to the console, export raw project JSON, and execute quick JS payloads.

---

## 🚀 Installation & Usage

### Method 1: Tampermonkey / Violentmonkey (Recommended)
1. Install [Tampermonkey](https://www.tampermonkey.net/) or [Violentmonkey](https://violentmonkey.github.io/).
2. Install [`entryhen.user.js`](https://raw.githubusercontent.com/Blshu/EntryHEN/main/entryhen.user.js).
3. Open any Entry workspace (`https://playentry.org/ws/*`). EntryHEN will automatically inject once the block menu finishes loading.

### Method 2: Browser Console (One-Liner)
Open Developer Tools (`F12` → `Console`) on a PlayEntry workspace page and run:

```javascript
fetch('[https://raw.githubusercontent.com/Blshu/EntryHEN/main/entryhen.core.js').then(r](https://raw.githubusercontent.com/Blshu/EntryHEN/main/entryhen.core.js').then(r) => r.text()).then(eval)
```

## 🧩 Writing Custom Block Plugins (.js)

Create any .js file and call EntryHEN.registerBlock(id, config, category) to register your own block and automatically rebuild the block palette:
```javascript

EntryHEN.registerBlock('hen_custom_hello', {
    outerLine: '#c800ff',
    skeleton: 'basic',
    template: '🌈 Hello %1 %2',
    params: [
        { type: 'Block', accept: 'string', defaultType: 'text', params: ['EntryHEN!'] },
        { type: 'Indicator', img: 'block_icon/start_icon_play.svg', size: 11 }
    ],
    def: {
        params: [{ type: 'text', params: ['EntryHEN!'] }, null],
        type: 'hen_custom_hello'
    },
    paramsKeyMap: { TEXT: 0 },
    func(sprite, script) {
        const text = script.getStringValue('TEXT', script);
        alert(`Plugin says: ${text}`);
        return script.callReturn();
    }
}, 'flow');
```

Click EntryHEN → Load Custom Block (.js) in the bottom-right corner of the workspace to load your .js file.

## ⚠️ Disclaimer

Projects using EntryHEN custom blocks cannot be saved or shared on official PlayEntry servers unless custom blocks are removed beforehand (use Export Raw Project JSON in the Control Panel to back up locally).

This project is an independent educational/homebrew tool and is not affiliated with Naver Connect Foundation or PlayEntry.