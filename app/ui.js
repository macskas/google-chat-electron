'use strict'
const { app, BrowserWindow, ipcMain, nativeImage, globalShortcut, Notification, Tray, dialog, nativeTheme} = require('electron');
const path = require('path');
const UserSettings = require('./settings/usersettings');
const globalEvents = require('./globalEvents');
const myLogger = require('./logger');
const url = require('url');
const shell = require('electron').shell;
const os = require('os');
const AutoUpdater = require('./ui/AutoUpdater');
const myTray = require('./ui/Tray');
const myNotification = require('./ui/Notification');
const myUnreadMessages = require('./ui/UnreadMessages');

let isAppQuitting = false;
let chatLoaderTimeout;

if (!app) {
    console.log("Electron is not available. You have to start your script with electron if you want to use it.");
    return false;
}

let appTitle = 'default.app.title';

if (process.env['CHROME_DESKTOP']) {
    appTitle = process.env['CHROME_DESKTOP'].replace(/\.desktop$/, '');
}

let chatWindow = null;
let offlineWindow = null;
let etcWindow = null;

let appUrl = "https://mail.google.com/chat/u/0/";
//appUrl = "https://1.1.2.3/test";
//appUrl = "https://example.com";

let last_error = {
    'url': '',
    'type': '',
    'message': '',
    'code': 0
};

const clearBadges = function () {
    app.setBadgeCount(0);
}

function getDetails() {
    return [
        'App Version: ' + app.getVersion(),
        'Electron version: ' + process.versions.electron,
        'Chrome version: ' + process.versions.chrome,
        'Platform: ' + [os.type(), os.release(), os.arch()].join(', '),
        'OS: ' + os.version(),
        'Locale: ' + app.getLocale()
    ]
}

nativeTheme.themeSource = 'dark';

const remote_send_offline = function (...args) {
    if (!offlineWindow || !offlineWindow.webContents)
        return false;
    offlineWindow.webContents.send(...args);
};


const remote_send_chat = function (...args) {
    if (!chatWindow || !chatWindow.webContents)
        return false;
    chatWindow.webContents.send(...args);
};

const remote_send_etc = function (...args) {
    if (!etcWindow || !etcWindow.webContents)
        return false;
    etcWindow.webContents.send(...args);
};

const load_offline = function() {
    if (!offlineWindow || !offlineWindow.webContents)
        return false;

    offlineWindow.loadURL(url.format({
        pathname: path.join(__dirname, '../resources/offline/index.html'),
        protocol: 'file:',
        slashes: true
    }));
};

const chatLoaderStop = function () {
    if (chatLoaderTimeout) {
        clearTimeout(chatLoaderTimeout);
        chatLoaderTimeout = false;
    }
}
const chatLoaderStart = function () {
    const ltimeout = UserSettings.get("loadurl.chat.timeout");
    chatLoaderStop();
    chatLoaderTimeout = setTimeout(function () {
        if (chatWindow) {
            chatWindow.destroy();
            chatWindow = null;
        }
        chatLoaderTimeout = false;
        remote_send_offline("load.error", {
            code: 0,
            message: `Connection timed out after ${ltimeout}s`,
            type: "manual",
            url: appUrl
        });
    }, ltimeout*1000);
}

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
        myTray.setStatus(statusMessage.join(" | "));
    } else {
        myTray.setStatus(null);
    }
});

ipcMain.on('preload.dom-ready', function (event, arg) {
    console.debug(`chatWindow::preload.dom-ready`, arg);
});

console.log('Starting up ... ', getDetails());

ipcMain.on("settings.save.request", function (event, save_list) {
    let response = [];
    for (let i=0; i<save_list.length; i++) {
        if (save_list[i].restore_default) {
            response.push( {
                key: save_list[i].key,
                ret: UserSettings.restore_default(save_list[i].key),
            } );
        } else {
            response.push( {
                key: save_list[i].key,
                ret: UserSettings.set(save_list[i].key, save_list[i].new)
            } );
        }
    }
    event.reply("settings.save.response", response);
    event.reply("settings.update", UserSettings.getAll());
});

ipcMain.on("settings.request", function (event, arg) {
    event.reply("settings.response", UserSettings.getAll());
});

ipcMain.on("about.check-for-updates", function (event) {
    AutoUpdater.checkForUpdates();
});

ipcMain.on("about.download-update", function (event) {
    AutoUpdater.downloadUpdate();
});

ipcMain.on("about.upgrade", function (event) {
    AutoUpdater.upgrade();
});

ipcMain.on('offline.retry.clicked', function(event, arg) {
    console.debug('offline.retry.clicked');

    if (chatWindow) {
        chatWindow.destroy();
        chatWindow = null;
    }

    chatLoaderStop();
    remote_send_offline('load.url', appUrl, UserSettings.get("loadurl.chat.timeout"));
    chatWindowCreate();
    chatLoaderStart();
});

ipcMain.on('preload.loaded', function (event, url) {
    console.log(`preload.loaded ${url}`);
});

ipcMain.on('offline.dom-ready', function (event, url) {
    console.log(`offline.dom-ready ${url}`);
    if (!offlineWindow) {
        return false;
    }

    remote_send_offline('load.url', appUrl, UserSettings.get("loadurl.chat.timeout"));
    chatWindowCreate();
    chatLoaderStart();
});

const offlineWindowCreate = function () {
    if (offlineWindow) {
        offlineWindow.destroy();
        offlineWindow = null;
    }

    const icon = nativeImage.createFromPath(path.join(app.getAppPath(), 'resources/icons/normal/256.png'));
    offlineWindow = new BrowserWindow({
        width: UserSettings.get("offlineWindow.width"),
        height: UserSettings.get("offlineWindow.height"),
        backgroundColor: 'lightgray',
        title: `${appTitle}-offline`,
        show: true,
        icon: icon,
        center: true,
        frame: true,
        autoHideMenuBar: true,
        webPreferences: {
            nodeIntegration: true,
            contextIsolation: false,
            sandbox: false,
            defaultEncoding: 'UTF-8',
            worldSafeExecuteJavaScript: true,
            enableRemoteModule: true,
            autoplayPolicy: 'no-user-gesture-required',
            webgl: false,
            nativeWindowOpen: true,
            disableBlinkFeatures: 'Auxclick'
        }
    });
    offlineWindow.webContents.session.setSpellCheckerEnabled(false);

    if (process.env.APP_ENV === "dev") {
        offlineWindow.webContents.openDevTools()
    }

    offlineWindow.on('closed', function () {
        console.debug('offlineWindow::closed');
        offlineWindowDestroy();
    });

    offlineWindow.on('close', function (evt) {
        console.debug('offlineWindow::close');
        evt.preventDefault();
        offlineWindowDestroy();
    });

    offlineWindow.webContents.on('did-finish-load', function () {
        console.debug('offlineWindow::did-finish-load');
    });

    offlineWindow.webContents.on('dom-ready', function () {
        const url = offlineWindow.webContents.getURL();
        const title = offlineWindow.webContents.getTitle();
        const type = offlineWindow.webContents.getType();
        console.debug(`offlineWindow::dom-ready ${url} ${title} ${type}`);
    });

    offlineWindow.webContents.on('will-navigate', function (details) {
        console.debug('offlineWindow::will-navigate', details);
    });

    offlineWindow.webContents.on('did-navigate', function (ev, url, httpResponseCode, httpStatusText) {
        console.debug('offlineWindow::did-navigate', url, httpResponseCode, httpStatusText);
    });

    offlineWindow.webContents.on('did-start-loading', function(e) {
        console.debug('offlineWindow::did-start-loading');
    });

    offlineWindow.webContents.on('did-stop-loading', function(e) {
        console.debug('offlineWindow::did-stop-loading');
    });

    offlineWindow.webContents.on('did-start-navigation', function(e, url) {
        console.debug(`offlineWindow::did-start-natigation '${url}'`);
    });
    offlineWindow.webContents.on('did-fail-load', function (e, errorCode, errorDescription, validatedURL, isMainFrame, frameProcessId, frameRoutingId) {
        console.warn('offlineWindow::did-fail-load', validatedURL, errorCode, errorDescription);
    });
    offlineWindow.webContents.on('did-fail-provisional-load', function (e, errorCode, errorDescription, validatedURL, isMainFrame, frameProcessId, frameRoutingId) {
        console.warn('offlineWindow::did-fail-provisional-load (cancelled)', validatedURL, errorCode, errorDescription);
    });

    let resizeTimer = null;
    offlineWindow.on('resize', () => {
        if (resizeTimer) {
            clearTimeout(resizeTimer);
            resizeTimer = false;
        }
        resizeTimer = setTimeout(function () {
            if (offlineWindow) {
                let {width, height} = offlineWindow.getBounds();
                console.debug(`offlineWindow::resize ${width}x${height}`);
                UserSettings.set("offlineWindow.width", width);
                UserSettings.set("offlineWindow.height", height);
            }
            resizeTimer = false;
        }, 500);
    });

    globalEvents.emit('window.create.offline', offlineWindow);
    load_offline();
}

const etcWindowDestroy = function () {
    if (etcWindow) {
        etcWindow.destroy();
        etcWindow = null;
    }
    globalEvents.emit('window.destroy.etc');
}

const etcWindowCreate = function () {
    etcWindowDestroy();

    const icon = nativeImage.createFromPath(path.join(app.getAppPath(), 'resources/icons/normal/256.png'));
    etcWindow = new BrowserWindow({
        width: UserSettings.get("etcWindow.width"),
        height: UserSettings.get("etcWindow.height"),
        backgroundColor: 'lightgray',
        title: `${appTitle}-etc`,
        show: true,
        icon: icon,
        center: true,
        frame: true,
        autoHideMenuBar: true,
        webPreferences: {
            nodeIntegration: true,
            contextIsolation: false,
            sandbox: false,
            defaultEncoding: 'UTF-8',
            worldSafeExecuteJavaScript: true,
            enableRemoteModule: true,
            autoplayPolicy: 'no-user-gesture-required',
            webgl: false,
            nativeWindowOpen: true,
            disableBlinkFeatures: 'Auxclick'
        }
    });
    etcWindow.webContents.session.setSpellCheckerEnabled(false);

    if (process.env.APP_ENV === "dev") {
        etcWindow.webContents.openDevTools()
    }

    etcWindow.on('closed', function () {
        console.debug('etcWindow::closed');
        etcWindowDestroy();
    });

    etcWindow.on('close', function (evt) {
        console.debug('etcWindow::close');
        evt.preventDefault();
        etcWindowDestroy();
    });

    etcWindow.webContents.on('dom-ready', function () {
        const url = etcWindow.webContents.getURL();
        const title = etcWindow.webContents.getTitle();
        const type = etcWindow.webContents.getType();
        console.debug(`etcWindow::dom-ready ${url} ${title} ${type}`);
        if (process.env.APP_MENU) {
            remote_send_etc("renderMenu", process.env.APP_MENU);
        }
    });

    etcWindow.once('ready-to-show', function () {
        etcWindow.setMenu(null);
        etcWindow.show();
        remote_send_etc("about.version", UserSettings.get("app.version"));
    });

    let resizeTimer = null;

    etcWindow.on('resize', () => {
        if (resizeTimer) {
            clearTimeout(resizeTimer);
            resizeTimer = false;
        }
        resizeTimer = setTimeout(function () {
            if (offlineWindow) {
                let {width, height} = etcWindow.getBounds();
                console.debug(`etcWindow::resize ${width}x${height}`);
                UserSettings.set("etcWindow.width", width);
                UserSettings.set("etcWindow.height", height);
            }
            resizeTimer = false;
        }, 500);
    });

    globalEvents.emit('window.create.etc');

    etcWindow.loadURL(url.format({
        pathname: path.join(__dirname, '../resources/etc/index.html'),
        protocol: 'file:',
        slashes: true
    }));
}


const offlineWindowDestroy = function () {
    if (offlineWindow) {
        offlineWindow.destroy();
        offlineWindow = null;
    }

    globalEvents.emit('window.destroy.offline');
}

const chatWindowCreate = function () {
    if (chatWindow) {
        chatWindow.destroy();
        chatWindow = null;
    }

    let currentFavicon = false;

    let chatLoaded = false;
    const icon = nativeImage.createFromPath(path.join(app.getAppPath(), 'resources/icons/normal/256.png'));
    chatWindow = new BrowserWindow({
        width: UserSettings.get("chatWindow.width"),
        height: UserSettings.get("chatWindow.height"),
        backgroundColor: 'lightgray',
        title: `${appTitle}`,
        show: false,
        minimizable: true,
        maximizable: true,
        icon: icon,
        autoHideMenuBar: true,
        center: true,
        frame: true,
        webPreferences: {
            preload: path.join(__dirname, 'resources/preload.js'),
            nodeIntegration: false,
            contextIsolation: false,
            sandbox: true,
            defaultEncoding: 'UTF-8',
            worldSafeExecuteJavaScript: true,
            enableRemoteModule: true,
            autoplayPolicy: 'no-user-gesture-required',
            webgl: false,
            nativeWindowOpen: true,
            disableBlinkFeatures: 'Auxclick'
        }
    });

    chatWindow.once('ready-to-show', () => {
        console.debug("chatWindow::ready-to-show");
        chatLoaded = true;
        chatLoaderStop();

        remote_send_offline("chat.loaded");
        offlineWindowDestroy();

        chatWindow.show();
    })

    if (process.env.APP_ENV === "dev") {
        chatWindow.webContents.openDevTools()
    }

    chatWindow.webContents.setWindowOpenHandler(({ url }) => {
        console.debug(`chatWindow::setWindowOpenHandler(${url})`);
        if (url.match(/^https:\/\/accounts\.google\.com/)) {
            chatWindow.webContents.loadURL(url);
            return { action: 'deny' };
        } else if (url.match(/^https:\/\/chat\.google\.com\/u\/[0-9]+/)) {
            chatWindow.webContents.loadURL(url);
            return { action: 'deny' };
        }
        shell.openExternal(url);
        return { action: 'deny' };
    });

    chatWindow.on('page-title-updated', function (ev, titleString) {
        console.log(`chatWindow::page-title-updated: '${titleString}'`);
    })

    chatWindow.on('focus', function () {
        remote_send_chat('unreadcount.update');
        globalEvents.emit('window.focus.chat');
    });

    chatWindow.on('blur', function () {
        globalEvents.emit('window.blur.chat');
    });

    chatWindow.on('closed', function () {
        console.debug('chatWindow::closed');
        chatWindowDestroy();
    });

    chatWindow.on('close', function (evt) {
        console.debug('chatWindow::close');

        if (!isAppQuitting) {
            evt.preventDefault();
            chatWindow.hide();
        }
    });

    chatWindow.webContents.on('did-finish-load', function () {
        console.debug('chatWindow::did-finish-load');
    });

    chatWindow.webContents.on('dom-ready', function () {
        const url = chatWindow.webContents.getURL();
        const title = chatWindow.webContents.getTitle();
        const type = chatWindow.webContents.getType();
        console.debug(`chatWindow::dom-ready ${url} ${title} ${type}`);
    });

    chatWindow.webContents.on('will-navigate', function (details) {
        console.debug('chatWindow::will-navigate', details);
    });
    chatWindow.webContents.on('did-navigate', function (ev, url, httpResponseCode, httpStatusText) {
        console.debug('chatWindow::did-navigate', url, httpResponseCode, httpStatusText);
    });
    chatWindow.webContents.on('page-favicon-updated', function (e, favicons) {
        console.debug('chatWindow::favicon-updated', favicons);
        if (!favicons || !favicons.length)
            return false;

        if (favicons[0].match(/favicon_chat/)) {
            myTray.setOnline(true);
        } else {
            myTray.setOnline(false);
        }

        if (currentFavicon !== favicons[0]) {
            console.debug(`favicon.changed from ${currentFavicon} -> ${favicons[0]}`);
            globalEvents.emit('favicon.chat.changed', currentFavicon, favicons[0]);
            currentFavicon = favicons[0];
            remote_send_chat('unreadcount.update');
        }
    });
    chatWindow.webContents.on('did-start-loading', function(e) {
        console.debug('chatWindow::did-start-loading');
    });
    chatWindow.webContents.on('did-stop-loading', function(e) {
        console.debug('chatWindow::did-stop-loading');
    });
    chatWindow.webContents.on('did-start-navigation', function(e, url) {
        console.debug(`chatWindow::did-start-natigation '${url}'`);
    });
    chatWindow.webContents.on('did-fail-load', function (e, errorCode, errorDescription, validatedURL, isMainFrame, frameProcessId, frameRoutingId) {
        console.warn('chatWindow::did-fail-load', validatedURL, errorCode, errorDescription);
        if (!chatLoaded) {
            if (chatWindow) {
                chatWindow.destroy();
                chatWindow = null;
            }
            last_error.code = errorCode;
            last_error.message = errorDescription;
            last_error.url = validatedURL;
            remote_send_offline("load.error", last_error);
            chatLoaderStop();
        }
    });
    chatWindow.webContents.on('did-fail-provisional-load', function (e, errorCode, errorDescription, validatedURL, isMainFrame, frameProcessId, frameRoutingId) {
        console.warn('chatWindow::did-fail-provisional-load (cancelled)', validatedURL, errorCode, errorDescription);
        if (!chatLoaded) {
            last_error.code = errorCode;
            last_error.message = errorDescription;
            last_error.url = validatedURL;
            last_error.type = "cancelled";
        }
    });
    chatWindow.webContents.session.setSpellCheckerEnabled(false);

    let resizeTimer = null;

    chatWindow.on('resize', () => {
        if (resizeTimer) {
            clearTimeout(resizeTimer);
            resizeTimer = false;
        }
        resizeTimer = setTimeout(function () {
            if (chatWindow) {
                let {width, height} = chatWindow.getBounds();
                console.debug(`chatWindow::resize ${width}x${height}`);
                UserSettings.set("chatWindow.width", width);
                UserSettings.set("chatWindow.height", height);
            }
            resizeTimer = false;
        }, 500);
    });

    if (UserSettings.get("notification.enabled", 1) === 1) {
        globalEvents.emit("notification.enable");
    } else {
        globalEvents.emit("notification.disable");
    }

    globalEvents.emit('window.create.chat', chatWindow);
    chatWindow.loadURL(appUrl);
}

const chatWindowDestroy = function () {
    if (chatWindow) {
        chatWindow.destroy();
        chatWindow = null;
    }

    globalEvents.emit('window.destroy.chat');
}


const destroyWindows = function () {
    chatWindowDestroy();
    offlineWindowDestroy();
    etcWindowDestroy();
}


app.setName(appTitle);
app.disableHardwareAcceleration();
app.whenReady().then(() => {
    const gotTheLock = app.requestSingleInstanceLock()
    if (!gotTheLock) {
        app.quit()
        return false;
    }
    let first_run = UserSettings.get("app.first_run", 0);
    UserSettings.setUserDataPath("default", app.getPath("userData"));

    /*
    const menu = new Menu();
    menu.append(new MenuItem({
        label: 'Electron',
        submenu: [{
            role: 'ctrl+f',
            accelerator: process.platform === 'darwin' ? 'Cmd+F' : 'Ctrl+F',
            click: () => {
                window.webContents.send('on-find');
            }
        }]
    }));
    Menu.setApplicationMenu(menu);*/

    if (process.platform === 'darwin') {
        const icon512 = nativeImage.createFromPath(path.join(app.getAppPath(), 'resources/icons/normal/512.png'));
        app.dock.setIcon(icon512);
    }

    globalEvents.on('reinit', function () {
        chatLoaderStop();
        destroyWindows();
        offlineWindowCreate();
    })

    globalEvents.emit("reinit");

    globalEvents.on('notification.disable', function () {
        if (chatWindow) {
            chatWindow.webContents.setAudioMuted(true);
        }
        remote_send_chat("notification.disable");
        console.debug('notification.disable');
    });

    globalEvents.on('notification.enable', function () {
        if (chatWindow) {
            chatWindow.webContents.setAudioMuted(false);
        }
        remote_send_chat("notification.enable");
        console.debug('notification.enable');
    });

    globalEvents.on('usersettings.modified.notification.enabled', function () {
        if (UserSettings.get('notification.enabled')) {
            globalEvents.emit("notification.enable");
        } else {
            globalEvents.emit("notification.disable");
        }
    });

    globalEvents.on('window.init.etc', function () {
        etcWindowCreate();
        etcWindow.show();
    });

    app.on("before-quit", function () {
        isAppQuitting = true;
        destroyWindows();
        console.log("app::event::before-quit");
    });

    app.on('second-instance', (event, commandLine, workingDirectory) => {
        console.log("app::event::second-instance");
        if (chatWindow) {
            if (chatWindow.isMinimized())
                chatWindow.restore()
            chatWindow.focus();
        } else if (offlineWindow) {
            if (offlineWindow.isMinimized())
                offlineWindow.restore()
            offlineWindow.focus();
        } else if (etcWindow) {
            if (etcWindow.isMinimized())
                etcWindow.restore()
            etcWindow.focus();
        }
    });

    globalEvents.on("usersettings.saved", function() {
        console.debug("usersettings.saved");
        remote_send_etc("settings.saved");
    });

    globalEvents.on('notification.throttle', function (arg) {
        remote_send_chat("notification.throttle", arg);
    });

    globalEvents.on("autoupdater.update-available", function (availableVersion) {
        remote_send_etc("about.update", "update-available", availableVersion);
    });

    globalEvents.on("autoupdater.checking-for-update", function () {
        remote_send_etc("about.update", "checking-for-update");
    });

    globalEvents.on("autoupdater.download-progress", function (info) {
        remote_send_etc("about.update", "download-progress", info);
    });

    globalEvents.on("autoupdater.update-not-available", function (availableVersion) {
        remote_send_etc("about.update", "update-not-available", availableVersion);
    });

    globalEvents.on("autoupdater.update-downloaded", function (availableVersion) {
        remote_send_etc("about.update", "update-downloaded", availableVersion);
    });

    globalEvents.on("autoupdater.error", function (errorString) {
        remote_send_etc("about.update", "error",errorString);
    });

});

app.on('window-all-closed', () => {
    console.log("app::window-all-closed");
})

app.on('will-quit', () => {
    console.log('app::will-quit');
});


