'use strict'

const {
    app, BrowserWindow, ipcMain,
    nativeImage, globalShortcut, Notification, Tray,
    dialog, nativeTheme, webFrameMain, Menu, contextBridge
} = require('electron');

const fs = require("fs");
const fs_extra = require('fs-extra');
const path = require('path');
const UserSettings = require('./settings/usersettings');
const globalEvents = require('./globalEvents');

const myLogger = require('./logger');
const { ensureDesktopEntry } = require('./ui/desktopEntry');
const { themeSource } = require('./ui/themeSource');
const AutoUpdater = require('./ui/AutoUpdater');
const myTray = require('./ui/Tray');
const myNotification = require('./ui/Notification');
const myUnreadMessages = require('./ui/UnreadMessages');

const etcWindow = require('./windows/etcWindow');
const offlineWindow = require('./windows/offlineWindow');
const chatWindow = require('./windows/chatWindow');
const externalEvents = require('./externalEvents');

if (!app) {
    console.log("Electron is not available. You have to start your script with electron if you want to use it.");
    return false;
}

if (process.platform === "linux") {
  app.commandLine.appendSwitch("no-sandbox");
}


let appTitle = 'google-chat-electron';

if (process.env['CHROME_DESKTOP']) {
    appTitle = process.env['CHROME_DESKTOP'].replace(/\.desktop$/, '');
}


const destroyWindows = function () {
    chatWindow.destroy();
    offlineWindow.destroy();
    etcWindow.destroy();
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
    UserSettings.set("app.version", app.getVersion());
    nativeTheme.themeSource = themeSource(UserSettings.get("ui.theme", "system"));
    globalEvents.on('usersettings.modified.ui.theme', function () {
        nativeTheme.themeSource = themeSource(UserSettings.get("ui.theme", "system"));
    });
    if (process.platform === "linux" && app.isPackaged && process.env.APPIMAGE && UserSettings.get("desktop.create_entry", 1)) {
        try {
            const entry = ensureDesktopEntry({
                appImage: process.env.APPIMAGE,
                iconFile: path.join(app.getAppPath(), "resources/icons/normal/512.png"),
            });
            if (entry.status === "created" || entry.status === "updated") {
                myLogger.add("info", `desktop entry ${entry.status}: ${entry.file}`);
            } else if (entry.status === "foreign") {
                myLogger.add("info", `desktop entry left alone, it was not written by this app: ${entry.file}`);
            }
            if (entry.iconError) {
                myLogger.add("warn", `cannot install the desktop entry icon (${entry.iconError})`);
            }
        } catch (e) {
            myLogger.add("warn", `cannot write the desktop entry (${e.message})`);
        }
    }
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

    Menu.setApplicationMenu(null);
    if (process.platform === 'darwin') {
        app.dock.setIcon(path.join(app.getAppPath(), 'resources/icons/normal/512.png'));
        Menu.setApplicationMenu(Menu.buildFromTemplate([]));
    }

    if (process.platform === "win32") {
        app.setAppUserModelId(require('./appId'));
    }

    globalEvents.on('reinit', function () {
        destroyWindows();
        offlineWindow.create();
    })

    globalEvents.emit("reinit");

    globalEvents.on('usersettings.modified.notification.enabled', function () {
        if (UserSettings.get('notification.enabled')) {
            globalEvents.emit("notification.enable");
        } else {
            globalEvents.emit("notification.disable");
        }
    });

    globalEvents.on('window.init.etc', function () {
        etcWindow.create();
        etcWindow.show();
    });

    app.on("before-quit", function () {
        destroyWindows();
        console.log("app::event::before-quit");
    });

    globalEvents.on('ui.clear.appdata', function () {
        const userdataPath = app.getPath('userData');
        const indexedDB = path.join(userdataPath, "IndexedDB");
        if (!fs.existsSync(indexedDB)) {
            dialog.showErrorBox("remove aborted", `It is unsafe to delete userDataPath. Directory does not exist: ${indexedDB}`);
            return false;
        }
        // on ubuntu 18.04 close all windows lead to SIGSEGV for some reason, but needs destroyAllWindows first

        fs_extra.remove(userdataPath)
            .then(function () {
                app.relaunch();
                app.quit();
            })
            .catch(function (e) {
                dialog.showErrorBox("userData remove failed.", `Delete failed. Please close application and remove the userData(${userdataPath}) manually.`);
            });
    });

    const restoreWindow = function (win) {
        if (!win) {
            return;
        }
        if (win.isMinimized()) {
            win.restore();
        }
        // The chat window is hidden (not destroyed) on close — focus() alone
        // will not reveal a hidden window on Linux, so show() it explicitly.
        if (!win.isVisible()) {
            win.show();
        }
        win.focus();
    };

    app.on('second-instance', (event, commandLine, workingDirectory) => {
        console.log("app::event::second-instance");
        const allWindows = BrowserWindow.getAllWindows();
        if (allWindows.length === 0) {
            // All windows were destroyed (closed to tray) — recreate the UI.
            globalEvents.emit('reinit');
            return;
        }
        restoreWindow(allWindows[0]);
    });

    app.on('activate', function (event, isVisible) {
        const allWin = BrowserWindow.getAllWindows();
        if (allWin.length > 0) {
            restoreWindow(allWin[0]);
        }
    });


});

app.on('window-all-closed', () => {
    console.log("app::window-all-closed");
})

app.on('will-quit', () => {
    console.log('app::will-quit');
});

