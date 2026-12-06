'use strict'

const { app, BrowserWindow, nativeTheme, Menu } = require('electron');

const path = require('path');
const UserSettings = require('./settings/usersettings');
const globalEvents = require('./globalEvents');

const { setupDesktopEntry, registerClearAppData } = require('./ui/appData');
const { themeSource } = require('./lib/themeSource');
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


const destroyWindows = function () {
    chatWindow.destroy();
    offlineWindow.destroy();
    etcWindow.destroy();
}

app.disableHardwareAcceleration();


app.whenReady().then(() => {
    nativeTheme.themeSource = themeSource(UserSettings.get("ui.theme", "system"));
    globalEvents.on('usersettings.modified.ui.theme', function () {
        nativeTheme.themeSource = themeSource(UserSettings.get("ui.theme", "system"));
    });
    setupDesktopEntry();
    registerClearAppData();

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

