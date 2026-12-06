const { THEMES } = require('../lib/themeSource');

const numberValidator = function (lVal) {
    let ret = [ 1, "OK" ];
    const tlval = typeof lVal;

    switch (tlval) {
        case 'string':
            if (lVal.match(/^-?[0-9]+$/)) {
                lVal = parseInt(lVal, 10);
            } else {
                return [ 0, "Invalid string input. Not a number" ];
            }
            break;
        case 'number':
            if (!Number.isFinite(lVal)) {
                return [ 0, "Not a number" ];
            }
            break;
        default:
            return [ 0, `Invalid input datatype: ${tlval}` ];
    }
    ret[2] = lVal;
    if (this.hasOwnProperty("min") && this.hasOwnProperty("max")) {
        if (lVal < this.min || lVal > this.max) {
            ret[0] = 0;
            ret[1] = `Invalid value. should be between ${this.min} and ${this.max}`;
        }
    } else if (this.hasOwnProperty("min")) {
        if (lVal < this.min) {
            ret[0] = 0;
            ret[1] = `Invalid value. should be higher or equal than ${this.min} `;
        }
    } else if (this.hasOwnProperty("max")) {
        if (lVal > this.max) {
            ret[0] = 0;
            ret[1] = `Invalid value. should be lower or equal than ${this.max} `;
        }
    }
    return ret;
}

const oneOf = (allowed) => function (lVal) {
    if (!allowed.includes(lVal)) {
        return [ 0, `should be one of ${allowed.join(", ")}` ];
    }
    return [ 1, "OK" ];
}

const githubTokenValidator = function (lVal) {
    if (typeof lVal !== "string") {
        return [ 0, "Invalid input datatype" ];
    }
    if (lVal === "" || lVal.match(/^(github_pat_[A-Za-z0-9_]{20,}|gh[opsu]_[A-Za-z0-9]{20,})$/)) {
        return [ 1, "OK" ];
    }
    return [ 0, "Not a GitHub token (expected github_pat_... or ghp_...)" ];
}

const default_settings = {
    "unreadcount.app_badge_method": { default: "inherit", description: "App badge counter method", type: "string", persistent: true, validator: oneOf([ "inherit", "notification" ]) },
    "unreadcount.tray_badge_method": { default: "inherit", description: "Tray badge icon method", type: "string", persistent: true, validator: oneOf([ "inherit", "notification" ]) },

    "notification.enabled": { default: 1, description: "Notification state", type: "boolean", internal: true, persistent: false },
    "notification.throttled": { default: 0, description: "Notification throttled", type: "boolean", internal: true, persistent: false },

    "notification.limit_count": { default: 1, description: "limit count", type: "number", min: 0, max: 3600, persistent: true, validator: numberValidator },
    "notification.limit_interval": { default: 10, description: "limit check interval", type: "number", min: 0, max: 1000, persistent: true, validator: numberValidator },

    "log.memory_buffer_size": { default: 500, description: "Maximum in-memory log entry", type: "number", min: 0, max: 10000, internal: true, persistent: true, validator: numberValidator },

    "loadurl.chat.timeout": { default: 60, description: "chat url load timeout", type: "number", min: 3, max: 1800, persistent: true, validator: numberValidator },

    "etcWindow.width": { default: 800, description: "etcWindow.width", type: "number", min: 0, max: 10000, internal: true, persistent: true, validator: numberValidator },
    "etcWindow.height": { default: 600, description: "etcWindow.height", type: "number", min: 0, max: 10000, internal: true, persistent: true, validator: numberValidator },

    "chatWindow.width": { default: 800, description: "chatWindow.width", type: "number", min: 0, max: 10000, internal: true, persistent: true, validator: numberValidator },
    "chatWindow.height": { default: 600, description: "chatWindow.height", type: "number", min: 0, max: 10000, internal: true, persistent: true, validator: numberValidator },

    "offlineWindow.width": { default: 800, description: "offlineWindow.width", type: "number", min: 0, max: 10000, internal: true, persistent: true, validator: numberValidator },
    "offlineWindow.height": { default: 600, description: "offlineWindow.height", type: "number", min: 0, max: 10000, internal: true, persistent: true, validator: numberValidator },

    "feature.status": { default: 0, description: "status parse", type: "boolean", internal: true, persistent: false },
    "feature.audioframe": { default: 0, description: "audioframe", type: "boolean", internal: true, persistent: false },
    "feature.rosterframe": { default: 0, description: "rosterframe", type: "boolean", internal: true, persistent: false },

    "chatwindow.status": { default: "", description: "currentStatus", type: "string", internal: true, persistent: false },
    "chatwindow.email": { default: "", description: "current email address", type: "string", internal: true, persistent: false },
    "chatwindow.userpath": { default: "", description: "current user path from url", type: "string", internal: true, persistent: false },
    "chatwindow.name": { default: "", description: "current name", type: "string", internal: true, persistent: false },
    "chatwindow.favicon": { default: "", description: "current favicon", type: "string", internal: true, persistent: false, mylogger: true },
    "chatwindow.title": { default: "", description: "current title", type: "string", internal: true, persistent: false, mylogger: false  },
    "chatwindow.proxy": { default: "", description: "Google Chat http/https proxy", type: "string", internal: false, persistent: true },

    "ui.theme": { default: "system", description: "Color theme of the settings, loader and chat windows", type: "string", internal: false, persistent: true, validator: oneOf(THEMES) },

    "desktop.create_entry": { default: 1, description: "Keep a desktop entry for the AppImage (dock badge, GNOME notifications)", type: "boolean", internal: false, persistent: true },

    "update.github_token": { default: "", description: "GitHub token for updates (fine-grained, this repository, Contents: read)", type: "secret", internal: false, persistent: true, validator: githubTokenValidator },

    "app.first_run": { default: 1, description: "app.first_run", type: "boolean", internal: true, persistent: true },
    "app.url": { default: "https://mail.google.com/chat/u/0/", description: "chat url", type: "string", internal: false, persistent: true },
    "app.version": { default: "1.0.0", description: "app.version", type: "string", internal: true, persistent: true },

    "event.script_enabled": { default: 0, description: "use event script", type: "boolean", internal: false, persistent: true },
    "event.script_path": { default: "", description: "event script path", type: "string", internal: false, persistent: true },
    "event.script_timeout": { default: 10, description: "event script timeout", type: "number", internal: false, persistent: true, min: 1, max: 3600, validator: numberValidator }
};

module.exports = default_settings;
