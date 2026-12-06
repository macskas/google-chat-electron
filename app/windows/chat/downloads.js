const { Notification, shell } = require("electron");
const globalEvents = require("../../globalEvents");
const myLogger = require("../../logger");

const createDownloadToast = function (getWindow) {
    const run = function (code) {
        const win = getWindow();
        if (!win || win.isDestroyed()) {
            return;
        }
        win.webContents.executeJavaScript(code).catch(() => {});
    };
    return {
        show(text) {
            run(`
            (function() {
                let t = document.getElementById('electron-download-toast');
                if (!t) {
                    t = document.createElement('div');
                    t.id = 'electron-download-toast';
                    t.style.cssText = 'position:fixed;bottom:0;left:0;right:0;height:32px;background:#202124;color:#e8eaed;font:13px/32px Roboto,sans-serif;padding:0 16px;z-index:2147483647;display:flex;align-items:center;border-top:1px solid #3c4043;transition:opacity .2s;';
                }
                t.textContent = ${JSON.stringify(text)};
                t.style.opacity = '1';
                document.body.appendChild(t);
            })();
        `);
        },
        hide() {
            run(`
            (function() {
                const t = document.getElementById('electron-download-toast');
                if (t) { t.style.opacity = '0'; setTimeout(() => t.remove(), 200); }
            })();
        `);
        },
    };
}

const attachedSessions = new WeakSet();

const attachDownloads = function (session, getWindow, toast) {
    if (attachedSessions.has(session)) {
        return;
    }
    attachedSessions.add(session);
    session.on('will-download', (event, item) => {
        const fileName = item.getFilename();
        console.debug(`chatWindow::will-download ${fileName} (${item.getTotalBytes()} bytes)`);
        getWindow()?.setProgressBar(0.01);
        toast.show(`Downloading ${fileName}…`);

        item.on('updated', (event, state) => {
            if (state === 'progressing') {
                if (item.getTotalBytes() > 0) {
                    const fraction = item.getReceivedBytes() / item.getTotalBytes();
                    const percent = Math.round(fraction * 100);
                    console.debug(`chatWindow::download-progress ${fileName} ${percent}%`);
                    getWindow()?.setProgressBar(fraction);
                    toast.show(`Downloading ${fileName}… ${percent}%`);
                } else {
                    getWindow()?.setProgressBar(0.5, { mode: 'indeterminate' });
                }
            } else if (state === 'interrupted') {
                getWindow()?.setProgressBar(-1);
                toast.hide();
            }
        });

        item.once('done', (event, state) => {
            getWindow()?.setProgressBar(-1);
            toast.hide();
            if (state !== 'completed') {
                myLogger.add("warn", `Download failed: ${fileName} (${state})`);
                return;
            }
            const savePath = item.getSavePath();
            myLogger.add("info", `Download complete: ${fileName}`);
            const notification = new Notification({ title: 'Download complete', body: fileName, silent: true });
            notification.on('click', () => {
                shell.showItemInFolder(savePath);
            });
            notification.on('failed', (event, error) => {
                globalEvents.emit('notification.failed', error);
            });
            notification.show();
        });
    });
}

module.exports = { createDownloadToast, attachDownloads };
