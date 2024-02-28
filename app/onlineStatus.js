const path = require('path');
const globalEvents = require('./globalEvents');
const myLogger = require('./logger');

const OnlineStatus = new (function () {
    const self = this;
    let ostate = false;

    this.setOnline = function () {
        globalEvents.emit("online.status.update", true);
        if (ostate === false) {
            globalEvents.emit("online.status.change", true);
            myLogger.add("info", "Google Chat is online.")
        }
        ostate = true;
    }

    this.setOffline = function () {
        globalEvents.emit("online.status.update", false);
        if (ostate === true) {
            globalEvents.emit("online.status.change", false);
            myLogger.add("warn", "Google Chat is offline.")
        }
        ostate = false;
    }
})();

module.exports = OnlineStatus;
