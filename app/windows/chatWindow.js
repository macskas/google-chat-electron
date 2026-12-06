const globalEvents = require("../globalEvents");
const {nativeImage, app, BrowserWindow, shell, webFrameMain, ipcMain, desktopCapturer, Notification, nativeTheme} = require("electron");
const { windowBackground } = require("../ui/themeSource");
const path = require("path");
const UserSettings = require("../settings/usersettings");
const url = require("url");
const os = require("os");
const myTray = require("../ui/Tray");
const fs = require("fs");
const myLogger = require('../logger');
const onlineStatus = require('../onlineStatus');

const windowType = 'chat';

const _myWindow = new (function() {
    const self = this;
    let myWindow = null;
    let appUrl = UserSettings.get('app.url');
    let last_error = {
        'url': '',
        'type': '',
        'message': '',
        'code': 0
    };

    let isAppQuitting = false;
    let chatLoaded = false;
    let originUrl = false;
    let originUrlBase = false;

    let audioframe_js = "";
    const downloadSessions = new WeakSet();
    let fixedProxyApplied = false;

    const applyProxySetting = function (ses) {
        const proxyRules = UserSettings.get("chatwindow.proxy");
        if (proxyRules.length > 0) {
            fixedProxyApplied = true;
            return ses.setProxy({ "mode": "fixed_servers", "proxyRules": proxyRules }).then(() => {
                myLogger.add("info", `Proxy settings applied. proxyRules='${proxyRules}'`);
            });
        }
        if (!fixedProxyApplied) {
            return Promise.resolve();
        }
        fixedProxyApplied = false;
        return ses.setProxy({ "mode": "system" }).then(() => {
            myLogger.add("info", "Proxy settings reset to the system configuration.");
        });
    };
    let unreadcountframe_js = "";

    this.remote_send = function (...args) {
        if (!myWindow || !myWindow.webContents)
            return false;
        myWindow.webContents.send(...args);
    }

    this.getWindow = function () {
        return myWindow;
    }

    this.show = function () {
        if (!myWindow)
            return;
        myWindow.show();
    }

    this.isChatLoaded = function () {
        return chatLoaded;
    }

    this.destroy = function () {
        if (myWindow) {
            myWindow.destroy();
            myWindow = null;
            globalEvents.emit(`window.destroyed.${windowType}`);
        }
        globalEvents.emit(`window.destroy.${windowType}`);
    }

    this.create = function () {
        self.destroy();
        const windowTitle = app.getName();
        const icon = nativeImage.createFromPath(path.join(app.getAppPath(), 'resources/icons/normal/256.png'));
        chatLoaded = false;
        let currentFavicon = false;

        myWindow = new BrowserWindow({
            width: UserSettings.get(`${windowType}Window.width`),
            height: UserSettings.get(`${windowType}Window.height`),
            backgroundColor: windowBackground(nativeTheme.shouldUseDarkColors),
            title: windowTitle,
            show: false,
            minimizable: true,
            maximizable: true,
            icon: icon,
            autoHideMenuBar: true,
            center: true,
            frame: true,
            menu: null,
            webPreferences: {
                preload: path.join(__dirname, '../resources/preload.chatwindow.js'),
                nodeIntegration: false,
                nodeIntegrationInSubFrames: false,
                contextIsolation: false,
                sandbox: true,
                defaultEncoding: 'UTF-8',
                autoplayPolicy: 'no-user-gesture-required',
                webgl: true,
                disableBlinkFeatures: 'Auxclick',
                spellcheck: false
            }
        });

        // Permission handlers for camera, microphone, screen share, notifications
        const allowedPermissions = ['media', 'mediaKeySystem', 'notifications', 'display-capture'];

        myWindow.webContents.session.setPermissionRequestHandler((webContents, permission, callback, details) => {
            callback(allowedPermissions.includes(permission));
        });

        myWindow.webContents.session.setPermissionCheckHandler((webContents, permission, requestingOrigin, details) => {
            return allowedPermissions.includes(permission);
        });

        // Screen share: use native OS picker (Electron 30+)
        myWindow.webContents.session.setDisplayMediaRequestHandler((request, callback) => {
            desktopCapturer.getSources({ types: ['screen', 'window'] }).then((sources) => {
                callback({ video: sources[0], audio: 'loopback' });
            });
        }, { useSystemPicker: true });

        const downloadSession = myWindow.webContents.session;
        if (!downloadSessions.has(downloadSession)) {
        downloadSessions.add(downloadSession);
        downloadSession.on('will-download', (event, item, webContents) => {
            const fileName = item.getFilename();
            const totalBytes = item.getTotalBytes();
            console.debug(`chatWindow::will-download ${fileName} (${totalBytes} bytes)`);

            // Taskbar progress: indeterminate while size unknown
            myWindow?.setProgressBar(0.01);
            showDownloadToast(`Downloading ${fileName}\u2026`);

            item.on('updated', (event, state) => {
                if (state === 'progressing') {
                    if (item.getTotalBytes() > 0) {
                        const fraction = item.getReceivedBytes() / item.getTotalBytes();
                        const percent = Math.round(fraction * 100);
                        console.debug(`chatWindow::download-progress ${fileName} ${percent}%`);
                        myWindow?.setProgressBar(fraction);
                        showDownloadToast(`Downloading ${fileName}\u2026 ${percent}%`);
                    } else {
                        // Unknown size — indeterminate progress
                        myWindow?.setProgressBar(0.5, { mode: 'indeterminate' });
                    }
                } else if (state === 'interrupted') {
                    myWindow?.setProgressBar(-1);
                    hideDownloadToast();
                }
            });

            item.once('done', (event, state) => {
                myWindow?.setProgressBar(-1);
                hideDownloadToast();
                if (state === 'completed') {
                    const savePath = item.getSavePath();
                    console.debug(`chatWindow::download-complete ${fileName}`);
                    myLogger.add("info", `Download complete: ${fileName}`);

                    const notification = new Notification({
                        title: 'Download complete',
                        body: fileName,
                        silent: true
                    });
                    notification.on('click', () => {
                        shell.showItemInFolder(savePath);
                    });
                    notification.on('failed', (event, error) => {
                        globalEvents.emit('notification.failed', error);
                    });
                    notification.show();
                } else {
                    console.warn(`chatWindow::download-failed ${fileName} (${state})`);
                }
            });
        });
        }

        myWindow.once('ready-to-show', () => {
            console.debug("chatWindow::ready-to-show");
            chatLoaded = true;
            globalEvents.emit('chat.loaded');
            myLogger.add("info", "chat loaded");
            myWindow.show();
        })

        if (process.env.APP_ENV === "dev") {
            myWindow.webContents.openDevTools();
        }

        myWindow.webContents.setWindowOpenHandler(({ url }) => {
            console.debug(`chatWindow::setWindowOpenHandler(${url})`);

            // Google auth — keep in main window
            if (url.match(/^https:\/\/accounts\.google\.com/)) {
                myWindow.webContents.loadURL(url);
                return { action: 'deny' };
            }

            // Google Meet — allow new window
            if (url.indexOf("https://meet.google.com") !== -1) {
                return { action: 'allow' };
            }

            // Google Chat URLs (both mail.google.com/chat and chat.google.com)
            const isChatUrl = url.match(/^https:\/\/(mail\.google\.com\/chat|chat\.google\.com)\/u\/[0-9]+/);
            if (isChatUrl) {
                // Attachment download — let session handle it (will-download fires)
                if (url.indexOf("get_attachment_url") !== -1) {
                    console.debug(`chatWindow::download-starting ${url.substring(0, 120)}`);
                    myWindow.setProgressBar(0.01, { mode: 'indeterminate' });
                    showDownloadToast('Preparing download\u2026');
                    myWindow.webContents.downloadURL(url);
                    return { action: 'deny' };
                }
                // Other chat navigation — stay in main window
                myWindow.webContents.loadURL(url);
                return { action: 'deny' };
            }

            // Google image CDN (lh3, lh4, etc.) - inline images clicked for fullscreen
            if (url.match(/^https:\/\/lh[0-9]+\.googleusercontent\.com\//)) {
                shell.openExternal(url);
                return { action: 'deny' };
            }

            // Google Drive links — open externally
            if (url.match(/^https:\/\/drive\.google\.com\//)) {
                shell.openExternal(url);
                return { action: 'deny' };
            }

            // Everything else — external browser
            shell.openExternal(url);
            return { action: 'deny' };
        });

        myWindow.on('page-title-updated', function (ev, titleString) {
            console.debug(`chatWindow::page-title-updated: '${titleString}'`);
            UserSettings.set("chatwindow.title", titleString);
        })

        myWindow.on('focus', function () {
            self.remote_send('unreadcount.request');
            globalEvents.emit('window.focus.chat');
            if (process.platform === "win32") {
                if (myWindow) {
                    myWindow.flashFrame(false);
                }
            }
        });

        myWindow.on('blur', function () {
            globalEvents.emit('window.blur.chat');
        });

        myWindow.on('closed', function () {
            console.debug('chatWindow::closed');
            self.destroy();
        });

        myWindow.on('close', function (evt) {
            console.debug('chatWindow::close');

            if (!isAppQuitting) {
                evt.preventDefault();
                myWindow.hide();
            }
        });

        myWindow.webContents.on('did-finish-load', function () {
            console.debug('chatWindow::did-finish-load');
        });

        myWindow.webContents.on('did-frame-navigate', function (event, myurl, httpResponseCode, httpStatusText, isMainFrame, frameProcessId, frameRoutingId) {
            if (!originUrlBase)
                return false;

            if (myurl.indexOf("/frame") !== -1 && myurl.indexOf("shell") !== -1 && myurl.indexOf("gtn-brain-iframe-id") !== -1 && myurl.indexOf("id=world") !== -1) {
                //console.debug('** roster frame **', myurl, frameProcessId, frameRoutingId);
                console.log("chatWindow::RosterFrame::navigate");
                const frame = webFrameMain.fromId(frameProcessId, frameRoutingId);
                if (frame) {
                    console.log("chatWindow::RosterFrame::found");
                    const codeUnreadCount = unreadcountframe_js.replace('{PARENT_ORIGIN}', originUrlBase);
                    frame.executeJavaScript(codeUnreadCount);
                }
            }
            //console.debug('chatWindow::did-frame-navigate', url, frameProcessId, frameRoutingId);


            if (myurl.match(/wfi=(gtn-brain-iframe-id|gtn-roster-iframe-id)/)) {
                console.log("chatWindow::AudioFrame::navigate");
                const frame = webFrameMain.fromId(frameProcessId, frameRoutingId);
                if (frame) {
                    console.log("chatWindow::AudioFrame::found");
                    const code = audioframe_js.replace('{PARENT_ORIGIN}', originUrlBase);
                    frame.executeJavaScript(code);
                }
            }
        });

        myWindow.webContents.on('did-frame-finish-load', function (event, isMainFrame, frameProcessId, frameRoutingId) {
            console.debug('chatWindow::did-frame-finish-load', frameProcessId, frameRoutingId);
        });

        myWindow.webContents.on('dom-ready', function () {
            const url = myWindow.webContents.getURL();
            const title = myWindow.webContents.getTitle();
            const type = myWindow.webContents.getType();
            console.debug(`chatWindow::dom-ready ${url} ${title} ${type}`);
        });

        myWindow.webContents.on('will-navigate', function (details) {
            console.debug('chatWindow::will-navigate', details);
        });
        myWindow.webContents.on('did-navigate', function (ev, url, httpResponseCode, httpStatusText) {
            console.debug('chatWindow::did-navigate', url, httpResponseCode, httpStatusText);
        });
        myWindow.webContents.on('page-favicon-updated', function (e, favicons) {
            console.debug('chatWindow::favicon-updated', favicons);
            if (!favicons || !favicons.length)
                return false;

            if (favicons[0].match(/chat_offline/) || favicons[0].match(/chat_[0-9]+_logo_favicon_gray_[0-9]+/)) {
                onlineStatus.setOffline();
            }  else if (favicons[0].match(/favicon_chat/) || favicons[0].match(/chat_[0-9]+_logo_favicon_(no_)?dot_[0-9]+/)) {
                onlineStatus.setOnline();
            } else {
                onlineStatus.setOffline();
            }

            if (currentFavicon !== favicons[0]) {
                console.debug(`favicon.changed from ${currentFavicon} -> ${favicons[0]}`);
                globalEvents.emit('favicon.chat.changed', currentFavicon, favicons[0]);
                UserSettings.set("chatwindow.favicon", favicons[0]);
                currentFavicon = favicons[0];
                self.remote_send('unreadcount.request');
            }
        });
        myWindow.webContents.on('did-start-loading', function(e) {
            console.debug('chatWindow::did-start-loading');
        });
        myWindow.webContents.on('did-stop-loading', function(e) {
            console.debug('chatWindow::did-stop-loading');
        });
        myWindow.webContents.on('did-start-navigation', function(e, url) {
            console.debug(`chatWindow::did-start-navigation '${url}'`);
        });
        myWindow.webContents.on('did-fail-load', function (e, errorCode, errorDescription, validatedURL, isMainFrame, frameProcessId, frameRoutingId) {
            console.warn('chatWindow::did-fail-load', validatedURL, errorCode, errorDescription);
            if (!chatLoaded) {
                self.destroy();
                last_error.code = errorCode;
                last_error.message = errorDescription;
                last_error.url = validatedURL;
                globalEvents.emit('chat.load.error', last_error);
            }
        });
        myWindow.webContents.on('did-fail-provisional-load', function (e, errorCode, errorDescription, validatedURL, isMainFrame, frameProcessId, frameRoutingId) {
            console.warn('chatWindow::did-fail-provisional-load (cancelled)', validatedURL, errorCode, errorDescription);
            if (!chatLoaded) {
                last_error.code = errorCode;
                last_error.message = errorDescription;
                last_error.url = validatedURL;
                last_error.type = "cancelled";
            }
        });

        let resizeTimer = null;

        myWindow.on('resize', () => {
            if (resizeTimer) {
                clearTimeout(resizeTimer);
                resizeTimer = false;
            }
            resizeTimer = setTimeout(function () {
                if (myWindow) {
                    let {width, height} = myWindow.getBounds();
                    console.debug(`chatWindow::resize ${width}x${height}`);
                    UserSettings.set(`${windowType}Window.width`, width);
                    UserSettings.set(`${windowType}Window.height`, height);
                }
                resizeTimer = false;
            }, 500);
        });

        if (UserSettings.get("notification.enabled", 1) === 1) {
            globalEvents.emit("notification.enable");
        } else {
            globalEvents.emit("notification.disable");
        }

        globalEvents.emit(`window.create.${windowType}`, myWindow);
        const windowToLoad = myWindow;
        applyProxySetting(windowToLoad.webContents.session).catch((e) => {
            myLogger.add("warn", `Proxy settings failed: ${e.message}`);
        }).finally(() => {
            if (myWindow === windowToLoad && !windowToLoad.isDestroyed()) {
                windowToLoad.loadURL(appUrl);
            }
        });
    }

    globalEvents.on('notification.disable', function () {
        self.remote_send("notification.disable");
    });

    globalEvents.on('notification.enable', function () {
        self.remote_send("notification.enable");
    });

    ipcMain.on('preload.loaded', function (event, url, isFrame) {
        console.log(`preload.loaded ${url}`);
        if (!myWindow || event.sender !== myWindow.webContents || isFrame) {
            return;
        }
        event.sender.send(UserSettings.get("notification.enabled", 1) === 1 ? "notification.enable" : "notification.disable");
        event.sender.send("notification.throttle", UserSettings.get("notification.throttled", 0) === 1);
        originUrl = url;
        const m = originUrl.match(/^(https?:\/\/[^\/]+)\//);
        if (m) {
            originUrlBase = m[1];
        }
    });

    ipcMain.on("userinfo.path", function (event, path) {
        //console.log(`** userinfo.path: '${path}'`);
        UserSettings.set("chatwindow.userpath", path);
    });
    ipcMain.on("userinfo.email", function (event, email) {
        //console.log(`** userinfo.email: '${email}'`);
        UserSettings.set("chatwindow.email", email);
    });

    ipcMain.on("userinfo.name", function (event, name) {
        //console.log(`** userinfo.name: '${name}'`);
        UserSettings.set("chatwindow.name", name);
    });

    ipcMain.on('chatWindow.AudioFrame.loaded', function (eventsourceOrigin) {
        myLogger.add('debug', 'AudioFrame detected (notification mute supported).');
        UserSettings.set("feature.audioframe", 1);
    });

    ipcMain.on('chatWindow.RosterFrame.loaded', function (eventsourceOrigin) {
        myLogger.add('debug', 'RosterFrame detected. (native notification counter enabled)');
        UserSettings.set("feature.rosterframe", 1);
    });

    ipcMain.on('preload.dom-ready', function (event, url, is_frame, parentLocation) {
        console.debug(`chatWindow::preload.dom-ready`, url, is_frame, parentLocation);
        if (is_frame || !myWindow || event.sender !== myWindow.webContents || !event.senderFrame || event.senderFrame !== myWindow.webContents.mainFrame) {
            return;
        }
        let pageUrl;
        try {
            pageUrl = new URL(event.senderFrame.url);
        } catch (e) {
            return;
        }
        if (pageUrl.origin !== "https://chat.google.com") {
            return;
        }
        console.log("chatWindow::TopLevelChat::found");
        for (const code of [unreadcountframe_js, audioframe_js]) {
            event.senderFrame.executeJavaScript(code.replace('{PARENT_ORIGIN}', pageUrl.origin)).catch(function (e) {
                console.warn(`chatWindow::TopLevelChat inject failed: ${e.message}`);
            });
        }
    });

    ipcMain.on('notification.click', function (event, arg) {
        console.debug('notification.click');
        if (!myWindow) {
            return false;
        }
        if (!myWindow.isVisible() || !myWindow.isFocused()) {
                myWindow.show();
        }
    });

    ipcMain.on('statusChanged', function (event, arg) {
        console.debug('chatWindow::event.statusChanged', arg);
        let statusMessage = [];
        if (arg.main.text) {
            if (arg.secondary.alt.length) {
                statusMessage.push(arg.secondary.alt);
            } else {
                statusMessage.push(arg.main.text);
            }
        }
        if (arg.main.tooltip) {
            statusMessage.push(arg.main.tooltip);
        }
        if (statusMessage) {
            UserSettings.set("feature.status", 1);
            UserSettings.set("chatwindow.status", statusMessage.join(" | "));
        } else {
            UserSettings.set("feature.status", 0);
            UserSettings.set("chatwindow.status", "");
        }
    });

    globalEvents.on(`window.request-destroy.${windowType}`, function () {
        self.destroy();
    });

    globalEvents.on('notification.throttle', function (arg) {
        if (myWindow) {
            myWindow.emit('audio-frame-sound', !arg);
        }
        self.remote_send("notification.throttle", arg);
    });

    globalEvents.on('chatWindow.clear.cache', function ()  {
        if (!myWindow || !myWindow.webContents || !myWindow.webContents.session)
            return false;
        myWindow.webContents.session.clearCache().then(function () {
            console.log("chatWindow::clear::cache::done");
            myLogger.add("info", "chatWindow::clear::cache::done");
        })
    });

    globalEvents.on('notification.new', function () {
        if (!myWindow) {
            return false;
        }
        if (process.platform === "win32") {
            myWindow.flashFrame(true);
        }
    });

    globalEvents.on('chatWindow.clear.cookies', function () {
        if (!myWindow || !myWindow.webContents || !myWindow.webContents.session)
            return false;

        myWindow.webContents.session.clearStorageData().then(function () {
            console.log("chatWindow::clear::cookie::done");
            myLogger.add("info", "chatWindow::clear::cookie::done");
            globalEvents.emit("reinit");
        });
    });

    //globalEvents.emit(`usersettings.modified.${key}`, key, oldValue, newValue);

    globalEvents.on('devconsole.open', function () {
        if (!myWindow || !myWindow.webContents) {
            return false;
        }
        try {
            myWindow.webContents.openDevTools();
        } catch (e) {
            console.warn(`Failed to open developer console. ${e.code}`);
        }
    });

    globalEvents.on('usersettings.modified.chatwindow.proxy', function (oldVal, newVal) {
        if (!myWindow || !myWindow.webContents || !myWindow.webContents.session) {
            return false;
        }
        const ses = myWindow.webContents.session;
        applyProxySetting(ses).then(() => ses.closeAllConnections()).then(() => {
            myLogger.add("info", "Close all connections for proxy settings change.");
            return ses.forceReloadProxyConfig();
        }).then(() => {
            myLogger.add("info", "Proxy config reloaded.");
        }).catch((e) => {
            myLogger.add("warn", `Proxy settings change failed: ${e.message}`);
        });
    });

    app.on("before-quit", function () {
        isAppQuitting = true;
    });

    const readAudioFrameJS = function () {
        try {
            const tmpjs = fs.readFileSync(path.join(__dirname, '../resources/preload.audioframe.js'));
            if (tmpjs && tmpjs.length) {
                audioframe_js = tmpjs.toString();
            }
        } catch (e) {
            console.log(e);
        }
    }

    const readUnreadCountFrameJS = function () {
        try {
            const tmpjs = fs.readFileSync(path.join(__dirname, '../resources/preload.unreadcountframe.js'));
            if (tmpjs && tmpjs.length) {
                unreadcountframe_js = tmpjs.toString();
            }
        } catch (e) {
            console.log(e);
        }
    }

    function showDownloadToast(text) {
        if (!myWindow || !myWindow.webContents) return;
        const escaped = text.replace(/\\/g, '\\\\').replace(/'/g, "\\'");
        myWindow.webContents.executeJavaScript(`
            (function() {
                let t = document.getElementById('electron-download-toast');
                if (!t) {
                    t = document.createElement('div');
                    t.id = 'electron-download-toast';
                    t.style.cssText = 'position:fixed;bottom:0;left:0;right:0;height:32px;background:#202124;color:#e8eaed;font:13px/32px Roboto,sans-serif;padding:0 16px;z-index:2147483647;display:flex;align-items:center;border-top:1px solid #3c4043;transition:opacity .2s;';
                }
                t.textContent = '${escaped}';
                t.style.opacity = '1';
                document.body.appendChild(t);
            })();
        `).catch(() => {});
    }

    function hideDownloadToast() {
        if (!myWindow || !myWindow.webContents) return;
        myWindow.webContents.executeJavaScript(`
            (function() {
                const t = document.getElementById('electron-download-toast');
                if (t) { t.style.opacity = '0'; setTimeout(() => t.remove(), 200); }
            })();
        `).catch(() => {});
    }

    readAudioFrameJS();
    readUnreadCountFrameJS();
})();


module.exports = _myWindow;
