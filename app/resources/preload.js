window.console.log("preload.js loaded");

(function () {
    const {ipcRenderer} = require('electron');

    let myCache = {
        unreadCount: 0
    };

    const updateUnreadCount = function (forceUpdate){
        const nl = document.querySelectorAll('[role=group][aria-label][data-tooltip-align] SPAN[aria-hidden=true]');
        if (!nl) {
            return false;
        }
        let unreadCount = 0;
        for (let i = 0; i < nl.length; i++) {
            if (nl[i].innerText.match(/^[0-9]+$/)) {
                unreadCount += parseInt(nl[i].innerText, 10);
            }
        }
        if (forceUpdate || unreadCount !== myCache.unreadCount) {
            myCache.unreadCount = unreadCount;
            ipcRenderer.send('unreadcount.update', myCache.unreadCount);
        }
        return true;
    };

    (function () {
        const NativeNotification = window.Notification;
        let notification_enabled = true;
        let notification_throttled = false;

        ipcRenderer.on('notification.disable', function () {
            notification_enabled = false;
        });

        ipcRenderer.on('notification.enable', function () {
            notification_enabled = true;
        });

        ipcRenderer.on('notification.throttle', function (arg, isThrottled) {
            console.log(`notification.throttle ${isThrottled}`);
            notification_throttled = isThrottled;
        });

        newNotification = function (title, options) {
            options.notification_enabled = notification_enabled;
            ipcRenderer.send('notification.new', {title: title, options: options });
            if (!notification_enabled || notification_throttled) {
                updateUnreadCount();
                return false;
            }
            const notifyInstance = new NativeNotification(title, options);
            notifyInstance.addEventListener('click', function () {
                ipcRenderer.send('notification.click');
            })
            updateUnreadCount();
            ipcRenderer.send('notification.shown', {title: title, options: options });
            return notifyInstance;
        }
        newNotification.requestPermission = NativeNotification.requestPermission.bind(NativeNotification);

        newNotification.requestPermission = NativeNotification.requestPermission.bind(NativeNotification);
        Object.defineProperty(newNotification, 'permission', {
            get: () => NativeNotification.permission,
        });
        window.Notification = newNotification;
    })();

    (function () {
        const targetSelector = 'HEADER DIV[aria-label][role=button][jscontroller][jsaction]';
        let previousStatus = {
            'hash': '',
            'main': {
                'text': '',
                'tooltip': ''
            },
            'secondary': {
                'text': '',
                'img': ''
            }
        };

        const emitStatusChanged = function (StatusItem) {
            let currentStatus = {
                'hash': '',
                'main': {
                    'text': '',
                    'tooltip': ''
                },
                'secondary': {
                    'text': '',
                    'img': '',
                    'alt': ''
                }
            };

            currentStatus.main.text = StatusItem.getAttribute('aria-label') ?? "";
            currentStatus.main.tooltip = StatusItem.getAttribute('data-tooltip') ?? "";

            const StatusItemSecondary = StatusItem.querySelector('[aria-hidden=true]');
            if (StatusItemSecondary) {
                if (StatusItemSecondary.tagName === 'DIV') {
                    currentStatus.secondary.text = StatusItemSecondary.innerText;
                } else if (StatusItemSecondary.tagName === 'IMG') {
                    currentStatus.secondary.img = StatusItemSecondary.getAttribute('src') ?? '';
                    currentStatus.secondary.alt = StatusItemSecondary.getAttribute('alt') ?? '';
                }
            }
            let hash = [];
            for (let key in currentStatus.main) {
                hash.push(`main.${key}.${currentStatus.main[key]}`);
            }
            for (let key in currentStatus.secondary) {
                hash.push(`secondary.${key}.${currentStatus.secondary[key]}`);
            }
            hash.sort();
            currentStatus.hash = hash.join(',');

            if (previousStatus.hash === currentStatus.hash) {
                return;
            }

            previousStatus = currentStatus;

            ipcRenderer.send('statusChanged', currentStatus);
        }

        const initObserver = () => {
            const StatusItem = document.querySelector(targetSelector);
            if (StatusItem) {
                emitStatusChanged(StatusItem);
            }
        }

        let interval;
        window.addEventListener('DOMContentLoaded', () => {
            clearInterval(interval);
            interval = setInterval(initObserver, 1000)
        });
    }());

    ipcRenderer.on('unreadcount.update', function () {
        console.log('ipcRenderer.unreadcount.update');
        updateUnreadCount(true);
    });

    ipcRenderer.send('preload.loaded', document.location.href);

    (function () {
        let interval;
        window.addEventListener('DOMContentLoaded', () => {
            console.log('DOMContentLoaded (preload)');
            ipcRenderer.send('preload.dom-ready', document.location.href);
            clearInterval(interval);
            interval = setInterval(function () {
                updateUnreadCount();
            }, 5000);
            updateUnreadCount();
        });
    })();
})();
