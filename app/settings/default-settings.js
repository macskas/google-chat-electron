const path = require('path');
const fs = require('fs');

let default_settings = {
    "unreadcount.app_badge_method": { default: "inherit", description: "App badge counter method", type: "string" },
    "unreadcount.tray_badge_method": { default: "inherit", description: "Tray badge icon method", type: "string" },
    "notification.enabled": { default: 1, description: "Notification state", type: "boolean" },
    "notification.limit_count": { default: 1, description: "limit count", type: "number", min: 0, max: 3600  },
    "notification.limit_interval": { default: 10, description: "limit check interval", type: "number", min: 0, max: 1000 },

    "log.memory_buffer_size": { default: 500, description: "Maximum in-memory log entry", type: "number", min: 0, max: 10000, internal: true },

    "loadurl.chat.timeout": { default: 60, description: "chat url load timeout", type: "number", min: 3, max: 1800 },

    "etcWindow.width": { default: 800, description: "etcWindow.width", type: "number", min: 0, max: 3000, internal: true },
    "etcWindow.height": { default: 600, description: "etcWindow.height", type: "number", min: 0, max: 3000, internal: true },

    "chatWindow.width": { default: 800, description: "chatWindow.width", type: "number", min: 0, max: 3000, internal: true },
    "chatWindow.height": { default: 600, description: "chatWindow.height", type: "number", min: 0, max: 3000, internal: true },

    "offlineWindow.width": { default: 800, description: "offlineWindow.width", type: "number", min: 0, max: 3000, internal: true },
    "offlineWindow.height": { default: 600, description: "offlineWindow.height", type: "number", min: 0, max: 3000, internal: true },

    "app.first_run": { default: 1, description: "app.first_run", type: "boolean", internal: true },
    "app.version": { default: "1.0.0", description: "app.version", type: "string", internal: true }
};

const numberValidator = function (lVal) {
    let ret = [ 1, "OK" ];
    const tlval = typeof lVal;

    switch (tlval) {
        case 'string':
            if (lVal.match(/^-?[0-9]+$/)) {
                lVal = parseInt(lVal);
            } else {
                return [ 0, "Invalid string input. Not a number" ];
            }
            break;
        case 'number':
            // OK
            break;
        default:
            return [ 0, `Invalid input datatype: ${tlval}` ];
    }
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

default_settings["notification.limit_interval"].validator = numberValidator;
default_settings["notification.limit_count"].validator = numberValidator;
default_settings["log.memory_buffer_size"].validator = numberValidator;
default_settings["loadurl.chat.timeout"].validator = numberValidator;

default_settings["unreadcount.app_badge_method"].validator = default_settings["unreadcount.tray_badge_method"].validator = function (lVal) {
    let ret = [ 1, "OK" ];
    const allowed_values = [ "inherit", "notification" ];
    if (allowed_values.indexOf(lVal) === -1) {
        ret[0] = 0;
        ret[1] = "Invalid value.";
        return ret;
    }
    return ret;
}

module.exports = default_settings;
