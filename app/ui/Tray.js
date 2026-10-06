const { Tray, nativeImage, app, Menu, dialog} = require('electron');
const path = require('path');
const UserSettings = require("../settings/usersettings");
const globalEvents = require('../globalEvents');


const myTray = new (function () {
    const self = this;
    let tray = null;
    let tray_mode = false;
    let is_online = false;

    let chatWindow = null;
    let offlineWindow = null;
    let etcWindow = null;
    let myStatus = null;
    let chatLoaded = false;

    const tray_size = process.platform === 'darwin' ? [ 24, 24 ] : [ 16, 16 ];
    const image_normal = nativeImage.createFromPath(path.join(__dirname, "../../resources/icons/normal/256.png")).resize({ width: tray_size[0], height: tray_size[1] });
    const image_offline = nativeImage.createFromPath(path.join(__dirname, "../../resources/icons/offline/256.png")).resize({ width: tray_size[0], height: tray_size[1] });
    const image_badge = nativeImage.createFromPath(path.join(__dirname, "../../resources/icons/badge/256.png")).resize({ width: tray_size[0], height: tray_size[1] });

    this.setTrayOffline = function () {
        if (tray_mode === "offline") {
            return false;
        }
        tray.setImage(image_offline);
        tray_mode = "offline";
    }
    this.setTrayBadge = function () {
        if (tray_mode === "badge") {
            return false;
        }
        tray.setImage(image_badge);
        tray_mode = "badge";
    }
    this.setTrayNormal = function () {
        if (tray_mode === "normal") {
            return false;
        }
        tray.setImage(image_normal);
        tray_mode = "normal";
    }

    const restoreDefaultWindow = function () {
        if (chatWindow && chatLoaded) {
            chatWindow.show();
        } else if (offlineWindow) {
            offlineWindow.show();
        } else {
            globalEvents.emit('reinit');
        }
    }

    this.updateTrayMenu = function () {
        let menuItems = [];
        menuItems.push({
            label: 'show',
            click: () => {
                restoreDefaultWindow();
            }
        });

        menuItems.push({
            label: 'settings',
            click: () => {
                globalEvents.emit('window.init.etc');
            }
        });

        let myNotificationStatusArray = [];
        if (UserSettings.get('notification.enabled', 1) === 1) {
            myNotificationStatusArray.push("on");
        } else {
            myNotificationStatusArray.push("off");
        }

        if (UserSettings.get('notification.throttled', 1) === 1) {
            myNotificationStatusArray.push("throttled")
        }
        const myNotificationStatus = myNotificationStatusArray.join(", ");

        menuItems.push({
            label: 'notifications',
            submenu: [
                { label: `status: ${myNotificationStatus}`, enabled: false },
                {
                    label: 'on',
                    click: () => {
                        UserSettings.set('notification.enabled', 1);
                    }
                },
                {
                    label: 'off',
                    click: () => {
                        UserSettings.set('notification.enabled', 0);
                    }
                }
            ]
        });

        /*
        menuItems.push({
            label: 'notifications toggle',
            click: () => {
                if (UserSettings.get('notification.enabled', 1) === 1) {
                    UserSettings.set('notification.enabled', 0);
                } else {
                    UserSettings.set('notification.enabled', 1);
                }
            }
        });
        let myNotificationStatus = null;
        if (UserSettings.get('notification.enabled', 1) === 1) {
            myNotificationStatus = "Notifications: on";
        } else {
            myNotificationStatus = "Notifications: off";
        }
        if (myNotificationStatus) {
            menuItems.push({
                enabled: false,
                label: `${myNotificationStatus}`
            });
        }*/

        if (myStatus) {
            menuItems.push({
                enabled: false,
                label: `${myStatus}`
            });
        }

        menuItems.push({
            type: "separator"
        });

        menuItems.push({
            label: 'reset',
            submenu: [
                {
                    label: 'reload UI',
                    click: () => {
                        globalEvents.emit("reinit");
                    }
                },
                {
                    label: 'clear browser cache',
                    click: () => {
                        globalEvents.emit("chatWindow.clear.cache");
                    }
                },
                {
                    label: 'clear cookies',
                    click: () => {
                        globalEvents.emit("chatWindow.clear.cookies");
                    }
                },
                {
                    label: 'clear appData',
                    click: () => {
                        const userdataPath = app.getPath('userData');

                        dialog.showMessageBox({
                            type: 'warning',
                            buttons: ['YES', 'NO'],
                            defaultId: 0,
                            message: 'Are you sure',
                            detail: `By clicking proceed the following dir will be deleted and application will be restarted.\nDirectory: ${userdataPath}`
                        }).then(function (response) {
                            if (response.response === 0) {
                                globalEvents.emit("ui.clear.appdata");
                            }
                        });
                    }
                }
            ]
        });

        menuItems.push({
            label: 'devConsole',
            click: () => {
                globalEvents.emit('devconsole.open');
            }
        });


        menuItems.push({
            label: 'quit',
            click: () => {
                app.quit();
            }
        });

        menuItems.push({
            enabled: false,
            label: 'version: '+UserSettings.get("app.version")
        });

        const trayMenu = Menu.buildFromTemplate(menuItems);
        tray.setContextMenu(trayMenu);
    }

    this.trayClicked = function () {
        if (process.platform === "win32" || process.platform === "linux") {
            restoreDefaultWindow();
        }
    }

    const _init = function () {
        tray = new Tray(image_offline);

        self.setTrayOffline();
        self.updateTrayMenu();

        tray.on('double-click', function () {
            self.trayClicked();
        });
        if (process.platform === "linux") {
            tray.on('click', function () {
                self.trayClicked();
            });
        }
        tray.setToolTip("Google Chat Electron");
    }

    this.setOnline = function (isOn) {
        if (isOn) {
            is_online = true;
        } else {
            is_online = false;
            myStatus = null;
        }
        return this;
    }

    this.setStatus = function (iStatus) {
        let updateMenu = false;
        if (iStatus !== myStatus) {
            updateMenu = true;
        }
        if (typeof(iStatus) === "string") {
            myStatus = iStatus;
        } else {
            myStatus = null;
        }
        if (updateMenu) {
            this.updateTrayMenu();
        }
        return false;
    }

    this.newMessage = function () {
        this.setTrayBadge();
    }

    this.noNewMessage = function () {
        if (is_online) {
            this.setTrayNormal();
        } else {
            this.setTrayOffline();
        }
    }

    this.destroy = function () {
        if (tray) {
            tray.destroy();
        }
    }

    globalEvents.on('window.create.chat', function (arg)  {
        chatWindow = arg;
    });

    globalEvents.on('window.destroy.chat', function ()  {
        chatWindow = null;
    });

    globalEvents.on('chat.loaded', function ()  {
        chatLoaded = true;
    });

    globalEvents.on('window.create.etc', function (arg)  {
        etcWindow = arg;
    });

    globalEvents.on('window.destroy.etc', function ()  {
        etcWindow = null;
    });

    globalEvents.on('window.create.offline', function (arg)  {
        offlineWindow = arg;
    });

    globalEvents.on('window.destroy.offline', function ()  {
        offlineWindow = null;
    });

    globalEvents.on('online.status.update', function (isOn) {
        self.setOnline(isOn);
    });

    globalEvents.on('usersettings.modified.chatwindow.status', function (oldVal, newVal)  {
        if (newVal === "") {
            self.setStatus(null);
        } else {
            self.setStatus(newVal);
        }
    });

    globalEvents.on('usersettings.modified.notification.enabled', function () {
        self.updateTrayMenu();
    });

    globalEvents.on('usersettings.modified.notification.throttled', function () {
        self.updateTrayMenu();
    });

    app.whenReady().then(() => {
        _init();
    });
})();

module.exports = myTray;
