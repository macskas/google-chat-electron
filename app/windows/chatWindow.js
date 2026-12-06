const globalEvents = require("../globalEvents");
const { app, BrowserWindow, shell, webFrameMain, ipcMain, desktopCapturer } = require("electron");
const { attachBase, persistSize, windowOptions } = require("./windowBase");
const path = require("path");
const UserSettings = require("../settings/usersettings");
const myLogger = require('../logger');
const onlineStatus = require('../onlineStatus');
const { isOnlineFavicon } = require('../lib/favicon');
const { decideWindowOpen } = require('../lib/windowOpenPolicy');
const { createDownloadToast, attachDownloads } = require('./chat/downloads');
const { frameScript } = require('./chat/frameScripts');

const windowType = 'chat';

const _myWindow = new (function() {
    const self = this;
    let myWindow = null;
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

    attachBase(self, windowType, () => myWindow, (w) => { myWindow = w; });
    const downloadToast = createDownloadToast(() => myWindow);

    this.create = function () {
        self.destroy();
        chatLoaded = false;
        let currentFavicon = false;

        myWindow = new BrowserWindow(windowOptions(windowType, {
            title: app.getName(),
            show: false,
            minimizable: true,
            maximizable: true,
            webPreferences: {
                preload: path.join(__dirname, '../inject/preload.chatwindow.js'),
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
        }));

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
                callback(sources.length ? { video: sources[0], audio: 'loopback' } : {});
            }).catch((e) => {
                myLogger.add("warn", `Screen share failed: ${e.message}`);
                callback({});
            });
        }, { useSystemPicker: true });

        attachDownloads(myWindow.webContents.session, () => myWindow, downloadToast);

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
            switch (decideWindowOpen(url)) {
                case "allow":
                    return { action: 'allow' };
                case "load":
                    myWindow.webContents.loadURL(url);
                    break;
                case "download":
                    myWindow.setProgressBar(0.01, { mode: 'indeterminate' });
                    downloadToast.show('Preparing download\u2026');
                    myWindow.webContents.downloadURL(url);
                    break;
                default:
                    shell.openExternal(url);
            }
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
                console.log("chatWindow::RosterFrame::navigate");
                const frame = webFrameMain.fromId(frameProcessId, frameRoutingId);
                if (frame) {
                    console.log("chatWindow::RosterFrame::found");
                    frame.executeJavaScript(frameScript('unreadcountframe', originUrlBase)).catch(() => {});
                }
            }


            if (myurl.match(/wfi=(gtn-brain-iframe-id|gtn-roster-iframe-id)/)) {
                console.log("chatWindow::AudioFrame::navigate");
                const frame = webFrameMain.fromId(frameProcessId, frameRoutingId);
                if (frame) {
                    console.log("chatWindow::AudioFrame::found");
                    frame.executeJavaScript(frameScript('audioframe', originUrlBase)).catch(() => {});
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

            if (isOnlineFavicon(favicons[0])) {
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

        persistSize(myWindow, windowType);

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
                windowToLoad.loadURL(UserSettings.get('app.url'));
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

    const fromChatWindow = (event) => !!myWindow && event.sender === myWindow.webContents;

    ipcMain.on("userinfo.path", function (event, path) {
        if (fromChatWindow(event)) {
            UserSettings.set("chatwindow.userpath", path);
        }
    });
    ipcMain.on("userinfo.email", function (event, email) {
        if (fromChatWindow(event)) {
            UserSettings.set("chatwindow.email", email);
        }
    });

    ipcMain.on("userinfo.name", function (event, name) {
        if (fromChatWindow(event)) {
            UserSettings.set("chatwindow.name", name);
        }
    });

    ipcMain.on('chatWindow.AudioFrame.loaded', function (event) {
        if (!fromChatWindow(event)) {
            return;
        }
        myLogger.add('debug', 'AudioFrame detected (notification mute supported).');
        UserSettings.set("feature.audioframe", 1);
    });

    ipcMain.on('chatWindow.RosterFrame.loaded', function (event) {
        if (!fromChatWindow(event)) {
            return;
        }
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
        for (const name of ['unreadcountframe', 'audioframe']) {
            event.senderFrame.executeJavaScript(frameScript(name, pageUrl.origin)).catch(function (e) {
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
        if (!fromChatWindow(event)) {
            return;
        }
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
        if (statusMessage.length) {
            UserSettings.set("feature.status", 1);
            UserSettings.set("chatwindow.status", statusMessage.join(" | "));
        } else {
            UserSettings.set("feature.status", 0);
            UserSettings.set("chatwindow.status", "");
        }
    });

    globalEvents.on('notification.throttle', function (arg) {
        self.remote_send("notification.throttle", arg);
    });

    globalEvents.on('chatWindow.clear.cache', function ()  {
        if (!myWindow || !myWindow.webContents || !myWindow.webContents.session)
            return false;
        myWindow.webContents.session.clearCache().then(function () {
            myLogger.add("info", "chatWindow::clear::cache::done");
        }).catch(function (e) {
            myLogger.add("warn", `chatWindow::clear::cache failed: ${e.message}`);
        });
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
            myLogger.add("info", "chatWindow::clear::cookie::done");
            globalEvents.emit("reinit");
        }).catch(function (e) {
            myLogger.add("warn", `chatWindow::clear::cookie failed: ${e.message}`);
        });
    });

    globalEvents.on('usersettings.modified.chatwindow.proxy', function () {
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

})();


module.exports = _myWindow;
