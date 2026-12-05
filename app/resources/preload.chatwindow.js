window.console.log("preload.js loaded");

(function () {
    const {ipcRenderer} = require('electron');
    const is_frame = (window.location !== window.parent.location);

    let frames = {
        'unreadcount': { 'origin': false, 'id': 'gtn-roster-iframe-id', 'loaded': false, 'self': false },
        'audio': { 'origin': false, 'id': 'gtn-brain-iframe-id', 'loaded': false, 'self': false }
    };

    let myCache = {
        unreadCount: 0,
        audio_muted: false
    };

    const sendMessageToFrame = function (frameAlias, lMsg) {
        if (typeof(lMsg) !== 'object')
            return false;

        if (!frames.hasOwnProperty(frameAlias))
            return false;

        if (!frames[frameAlias].loaded) {
            console.debug(`sendMessageToFrame(${frameAlias}) prevented. Frame is not yet loaded.`, lMsg);
            return false;
        }

        const f_id = frames[frameAlias].id;
        if (frames[frameAlias].self) {
            lMsg.origin = document.location.origin;
            window.postMessage('CUSTOM_ELECTRON_MESSAGE,' + JSON.stringify(lMsg), document.location.origin);
            return true;
        }

        let f_origin = frames[frameAlias].origin;
        if (f_origin === false) {
            let f_obj = document.getElementById(f_id);
            if (!f_obj || f_obj.tagName !== 'IFRAME' || !f_obj.src)
                return false;
            try {
                const lUrl = new URL(f_obj.src);
                frames[frameAlias].origin = lUrl.origin;
                f_origin = lUrl.origin;
            } catch (e) {
                return false;
            }
        }
        let f_obj = document.getElementById(f_id);
        if (!f_obj || f_obj.tagName !== 'IFRAME') {
            return false;
        }

        lMsg.origin = document.location.origin;
        try {
            f_obj.contentWindow.postMessage('CUSTOM_ELECTRON_MESSAGE,' + JSON.stringify(lMsg), f_origin);
        } catch (e) {
            console.warn(`sendMessageToFrame - unable to communicate with frame: ${frameAlias}, origin: ${f_origin}`);
        }
    }
    const updateUnreadCount_v1 = function (forceUpdate){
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

    const updateUnreadCount_v2 = function (lUnreadCount, forceUpdate) {
        if (forceUpdate || lUnreadCount !== myCache.unreadCount) {
            myCache.unreadCount = lUnreadCount;
            ipcRenderer.send('unreadcount.update', myCache.unreadCount);
        }
    };

    const updateUnreadCount_request_frame = function () {
        sendMessageToFrame('unreadcount', { action: 'unreadcount.request' });
    };

    const audio_cache_status_changed = function () {
        if (myCache.audio_muted) {
            sendMessageToFrame('audio', {'action': 'mute'});
        } else {
            sendMessageToFrame('audio', {'action': 'unmute'});
        }
    };

    (function () {

        let current_path = "";
        let current_email = "";
        let current_name = "";

        const extract_and_send_username = function () {
            if (typeof(window.GLOBALS) !== 'object')
                return false;
            if (typeof(window.GLOBALS.length) !== 'number')
                return false;

            let multiuser_path = "";
            let extracted_email_address = "";
            let extracted_name = "";

            for (let i=0; i<window.GLOBALS.length; i++) {
                const curData = window.GLOBALS[i];
                if (typeof(curData) !== 'string')
                    continue;
                if (i > 100)
                    break;
                if (multiuser_path === "" && curData.match(/^\/chat\/u\/[0-9]+$/)) {
                    multiuser_path = curData;
                } else if (extracted_email_address === "" && curData.match(/^[^@]+@.+\.[a-z0-9]+$/)) {
                    extracted_email_address = curData;
                }
                if (extracted_email_address.length && multiuser_path.length)
                    break;
            }

            if (extracted_email_address.length === 0) {
                const nlist = document.querySelectorAll("a[aria-label][href]");
                for (let i=0; i<nlist.length; i++) {
                    const a_label = nlist[i].getAttribute("aria-label");
                    const a_href = nlist[i].getAttribute("href");
                    if (a_href.match(/google\.com/) && a_label.match(/\(\s*[^@]+@.+\.[a-z0-9]+\s*\)/)) {
                        const m = a_label.match(/\(\s*([^@]+@.+\.[a-z0-9]+)\s*\)/);
                        if (m && m.length === 2) {
                            extracted_email_address = m[1];
                        }
                    }
                }
            }

            if (extracted_name.length === 0) {
                const nlist = document.querySelectorAll("a[aria-label][href]");
                for (let i=0; i<nlist.length; i++) {
                    const a_label = nlist[i].getAttribute("aria-label");
                    const a_href = nlist[i].getAttribute("href");
                    if (a_href.match(/google\.com/) && a_label.match(/\(\s*[^@]+@.+\.[a-z0-9]+\s*\)/)) {
                        const m = a_label.match(/^[^:]+:\s*(.*?)\s*\n\(\s*([^@]+@.+\.[a-z0-9]+)\s*\)/);
                        if (m && m.length === 3) {
                            const lname = m[1].trim();
                            if (lname.length) {
                                extracted_name = lname;
                            }
                        }
                    }
                }
            }

            if (multiuser_path.length === 0) {
                const m = document.location.href.match(/^(http[^?&#]+)/);
                if (m && m.length === 2) {
                    multiuser_path = m[1];
                }
            }

            if (multiuser_path !== current_path) {
                ipcRenderer.send("userinfo.path", multiuser_path);
                current_path = multiuser_path;
            }

            if (extracted_email_address !== current_email) {
                ipcRenderer.send("userinfo.email", extracted_email_address);
                current_email = extracted_email_address;
            }

            if (extracted_name !== current_name) {
                ipcRenderer.send("userinfo.name", extracted_name);
                current_name = extracted_name;
            }
        }

        window.setInterval(function () {
            extract_and_send_username();
        }, 1000);
    })();

    (function () {
        if (is_frame) {
            return;
        }
        const NativeNotification = window.Notification;
        let notification_enabled = true;
        let notification_throttled = false;

        const update_audio_cache = function () {
            let ltmp = false;

            if (!notification_enabled) {
                ltmp = true;
            }
            if (notification_throttled) {
                ltmp = true;
            }
            if (ltmp !== myCache.audio_muted) {
                myCache.audio_muted = ltmp;
                audio_cache_status_changed();
            }
        }

        ipcRenderer.on('notification.disable', function () {
            console.log('notification.disable');
            notification_enabled = false;
            update_audio_cache();
        });

        ipcRenderer.on('notification.enable', function () {
            console.log('notification.enable');
            notification_enabled = true;
            update_audio_cache();
        });

        ipcRenderer.on('notification.throttle', function (arg, isThrottled) {
            console.log(`notification.throttle ${isThrottled}`);
            notification_throttled = isThrottled;
            update_audio_cache();
        });

        newNotification = function (title, options) {
            options.notification_enabled = notification_enabled;
            ipcRenderer.send('notification.new', {title: title, options: options });
            updateUnreadCount_request_frame();
            if (!notification_enabled || notification_throttled) {
                return new (function () { this.close = function() {} })();
            }
            const notifyInstance = new NativeNotification(title, options);
            notifyInstance.addEventListener('click', function () {
                ipcRenderer.send('notification.click');
            });
            const showTimeout = setTimeout(function () {
                ipcRenderer.send('notification.failed', 'the notification was not displayed within 5s');
            }, 5000);
            notifyInstance.addEventListener('show', function () {
                clearTimeout(showTimeout);
            });
            notifyInstance.addEventListener('close', function () {
                clearTimeout(showTimeout);
            });
            ipcRenderer.send('notification.shown', {title: title, options: options });
            return notifyInstance;
        }
        newNotification.requestPermission = NativeNotification.requestPermission.bind(NativeNotification);
        Object.defineProperty(newNotification, 'permission', {
            get: () => NativeNotification.permission,
        });
        window.Notification = newNotification;
    })();

    (function () {
        if (is_frame) {
            return;
        }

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

    ipcRenderer.on('unreadcount.request', function () {
        console.log('ipcRenderer.unreadcount.request');
        updateUnreadCount_request_frame();
    });

    ipcRenderer.on('unreadcount.health', function (event, health) {
        if (health.ok) {
            console.info('[unreadcount] detection healthy again');
        } else {
            console.warn(`[unreadcount] detection broken: ${health.problem}`, health);
        }
    });

    ipcRenderer.send('preload.loaded', document.location.href, is_frame);

    (function () {
        if (!is_frame) {
            const isTrustedSource = function (e) {
                if (e.source === window) {
                    return e.origin === document.location.origin;
                }
                return Object.values(frames).some(function (f) {
                    const el = document.getElementById(f.id);
                    return el && el.tagName === 'IFRAME' && el.contentWindow === e.source;
                });
            };

            window.addEventListener('message', function (e) {
                if (!e.data || typeof(e.data) !== 'string' || e.data.length < 25)
                    return false;
                if (!isTrustedSource(e))
                    return false;

                let cem = false;
                if (e.data.indexOf('CUSTOM_ELECTRON_MESSAGE,{') === 0) {
                    e.preventDefault();
                    try {
                        cem = JSON.parse(e.data.substring(24));
                    } catch (e) {
                        return false;
                    }
                }
                if (typeof(cem) !== 'object')
                    return false;

                if (!cem.hasOwnProperty('action') || !cem.hasOwnProperty('origin'))
                    return false;

                switch (cem.action) {
                    case 'frame.loaded.unreadcount':
                        frames["unreadcount"].loaded = true;
                        frames["unreadcount"].self = frames["unreadcount"].self || (e.source === window);
                        ipcRenderer.send('chatWindow.RosterFrame.loaded');
                        updateUnreadCount_request_frame();
                        break;
                    case 'unreadcount.changed':
                        if (cem.hasOwnProperty('count')) {
                            updateUnreadCount_v2(cem["count"]);
                            console.log("UnreadCount received: ", cem["count"]);
                        }
                        break;
                    case 'unreadcount.support.enabled':
                        ipcRenderer.send('unreadcount.support', true);
                        break;
                    case 'unreadcount.support.disabled':
                        ipcRenderer.send('unreadcount.support', false);
                        updateUnreadCount_v2(0);
                        break;

                    case 'frame.loaded.audio':
                        frames["audio"].loaded = true;
                        frames["audio"].self = frames["audio"].self || (e.source === window);
                        ipcRenderer.send('chatWindow.AudioFrame.loaded');
                        audio_cache_status_changed();
                        break;

                    case 'audioframe.play':

                        break;
                    case 'audioframe.setAudioPlayStatus':

                        break;
                }
            });
        }
    })();

    (function () {
        window.addEventListener('DOMContentLoaded', () => {
            if (!is_frame) {
                console.log('DOMContentLoaded (preload)', document.location.href, is_frame);
            }
            ipcRenderer.send('preload.dom-ready', document.location.href, is_frame);
        });
    })();
})();
