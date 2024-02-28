const globalEvents = require("../globalEvents");
const {nativeImage, app, BrowserWindow, shell, webFrameMain, ipcMain} = require("electron");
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
            backgroundColor: 'darkgray',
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
                worldSafeExecuteJavaScript: true,
                enableRemoteModule: true,
                autoplayPolicy: 'no-user-gesture-required',
                webgl: false,
                nativeWindowOpen: true,
                disableBlinkFeatures: 'Auxclick',
                spellcheck: false
            }
        });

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
            if (url.match(/^https:\/\/accounts\.google\.com/)) {
                myWindow.webContents.loadURL(url);
                return {action: 'deny'};
            } else if (url.match(/^https:\/\/chat\.google\.com\/u\/[0-9]+/)) {
                if (url.indexOf("get_attachment_url") !== -1) {
                    if (url.indexOf("DOWNLOAD_URL") !== -1) {
                        myWindow.webContents.loadURL(url);
                        return { action: 'deny' };
                    }
                    return { action: 'allow' };
                }
                myWindow.webContents.loadURL(url);
                return { action: 'deny' };
            } else if (url.indexOf("https://meet.google.com") !== -1) {
                return { action: 'allow' };
            }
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

            if (favicons[0].match(/chat_offline/)) {
                onlineStatus.setOffline();
            }  else if (favicons[0].match(/favicon_chat/)) {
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
            console.debug(`chatWindow::did-start-natigation '${url}'`);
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
        const proxyRules = UserSettings.get("chatwindow.proxy");
        if (proxyRules.length > 0) {
            myWindow.webContents.session.setProxy({
                "mode": "fixed_servers",
                "proxyRules": proxyRules
            }).then(() => {
                myLogger.add("info", `Proxy settings applied. proxyRules='${proxyRules}'`);
            });
        }
        myWindow.loadURL(appUrl);
    }

    globalEvents.on('notification.disable', function () {
        self.remote_send("notification.disable");
    });

    globalEvents.on('notification.enable', function () {
        self.remote_send("notification.enable");
    });

    ipcMain.on('preload.loaded', function (event, url) {
        console.log(`preload.loaded ${url}`);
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
        const proxyRules = UserSettings.get("chatwindow.proxy");
        if (proxyRules.length > 0) {
            myWindow.webContents.session.setProxy({
                "mode": "fixed_servers",
                "proxyRules": proxyRules
            }).then(() => {
                myLogger.add("info",`Proxy settings changed. proxyRules='${proxyRules}'`);
            });
        } else {
            myWindow.webContents.session.setProxy({
                "mode": "auto_detect"
            }).then(() => {
                myLogger.add("info",`Proxy settings changed. proxyRules='${proxyRules}'`);
            });
        }
        myWindow.webContents.session.closeAllConnections().then(function () {
            myLogger.add("info", "Close all connections for proxy settings change.");
            myWindow.webContents.session.forceReloadProxyConfig().then(function () {
                myLogger.add("info", "Proxy config reloaded.");
            })
        })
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

    readAudioFrameJS();
    readUnreadCountFrameJS();
})();


module.exports = _myWindow;
