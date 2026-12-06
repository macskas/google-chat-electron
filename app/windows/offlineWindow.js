const globalEvents = require("../globalEvents");
const { app, BrowserWindow, ipcMain } = require("electron");
const { attachBase, persistSize, localPageOptions } = require("./windowBase");
const path = require("path");
const UserSettings = require("../settings/usersettings");
const chatWindow = require('./chatWindow');
const myLogger = require('../logger');

const windowType = 'offline';

const _myWindow = new (function() {
    const self = this;
    let myWindow = null;

    let chatLoaderTimeout = false;
    let chatLoaded = true;

    attachBase(self, windowType, () => myWindow, (w) => { myWindow = w; });

    this.create = function () {
        self.destroy();
        chatLoaded = false;
        const options = localPageOptions(windowType);
        myWindow = new BrowserWindow(options);
        myWindow.setTitle(options.title);

        if (process.env.APP_ENV === "dev") {
            myWindow.webContents.openDevTools()
        }

        myWindow.on('closed', function () {
            console.debug(`${windowType}Window::closed`);
            self.destroy();
        });

        myWindow.on('close', function (evt) {
            console.debug(`${windowType}Window::close`);
            evt.preventDefault();
            self.destroy();
        });

        myWindow.webContents.on('did-finish-load', function () {
            console.debug(`${windowType}Window::did-finish-load`);
        });

        myWindow.webContents.on('dom-ready', function () {
            const url = myWindow.webContents.getURL();
            const title = myWindow.webContents.getTitle();
            const type = myWindow.webContents.getType();
            console.debug(`${windowType}Window::dom-ready ${url} ${title} ${type}`);
        });

        myWindow.webContents.on('will-navigate', function (details) {
            console.debug(`${windowType}Window::will-navigate`, details);
        });

        myWindow.webContents.on('did-navigate', function (ev, url, httpResponseCode, httpStatusText) {
            console.debug(`${windowType}Window::did-navigate`, url, httpResponseCode, httpStatusText);
        });

        myWindow.webContents.on('did-start-loading', function (e) {
            console.debug(`${windowType}Window::did-start-loading`);
        });

        myWindow.webContents.on('did-stop-loading', function (e) {
            console.debug(`${windowType}Window::did-stop-loading`);
        });

        myWindow.webContents.on('did-start-navigation', function (e, url) {
            console.debug(`${windowType}Window::did-start-navigation '${url}'`);
        });
        myWindow.webContents.on('did-fail-load', function (e, errorCode, errorDescription, validatedURL, isMainFrame, frameProcessId, frameRoutingId) {
            console.warn(`${windowType}Window::did-fail-load`, validatedURL, errorCode, errorDescription);
        });
        myWindow.webContents.on('did-fail-provisional-load', function (e, errorCode, errorDescription, validatedURL, isMainFrame, frameProcessId, frameRoutingId) {
            console.warn(`${windowType}Window::did-fail-provisional-load (cancelled)`, validatedURL, errorCode, errorDescription);
        });

        persistSize(myWindow, windowType);

        globalEvents.emit(`window.create.${windowType}`, myWindow);
        load_offline();
    }

    const load_offline = function() {
        if (!myWindow || !myWindow.webContents)
            return false;

        myWindow.loadFile(path.join(__dirname, '../../resources/offline/index.html'));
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
            chatWindow.destroy();
            chatLoaderTimeout = false;
            self.remote_send("load.error", {
                code: 0,
                message: `Connection timed out after ${ltimeout}s`,
                type: "manual",
                url: UserSettings.get('app.url')
            });
        }, ltimeout*1000);
    }

    ipcMain.on('offline.retry.clicked', function(event, arg) {
        console.debug('offline.retry.clicked');
        chatWindow.destroy();

        chatLoaderStop();
        self.remote_send('load.url', UserSettings.get('app.url'), UserSettings.get("loadurl.chat.timeout"));
        chatWindow.create();

        chatLoaderStart();
    });


    ipcMain.on('offline.dom-ready', function (event, url) {
        console.log(`offline.dom-ready ${url}`);
        if (!myWindow) {
            return false;
        }

        self.remote_send('load.url', UserSettings.get('app.url'), UserSettings.get("loadurl.chat.timeout"));
        chatWindow.create();

        chatLoaderStart();
    });


    globalEvents.on('reinit', function () {
        chatLoaderStop();
    });

    globalEvents.on('chat.loaded', function () {
        chatLoaded = true;
        chatLoaderStop();
        self.remote_send("chat.loaded");
        self.destroy();
    });

    globalEvents.on('chat.load.error', function (last_error) {
        chatLoaderStop();
        self.remote_send("load.error", last_error);
        myLogger.add("warn", `Failed to load url: ${last_error.url}. error: ${last_error.message}, code: ${last_error.code}`);
    });
})();


module.exports = _myWindow;
