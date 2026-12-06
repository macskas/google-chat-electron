'use strict';

const pad = (n) => String(n).padStart(2, '0');

const formatTime = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;

const myLogger = new (function () {
    let entries = [];
    let maxLength = 1000;

    this.setMaxLength = function (mlen) {
        if (!mlen)
            return false;
        if (typeof mlen !== 'number')
            return false;
        if (mlen<0 || mlen>1000000)
            return false;
        if (maxLength !== mlen) {
            maxLength = mlen;
            if (entries.length >= maxLength) {
                this.reset();
            }
            return true;
        }
        return false;
    }

    this.reset = function () {
        entries = [];
        return true;
    }

    this.add = function (level, message) {
        const now = new Date();

        entries.push({ level: level, message: message, created_at: formatTime(now), created_at_date: now });
        if (entries.length > maxLength) {
            entries.shift();
        }
        if (console.hasOwnProperty(level)) {
            console[level](message);
        } else {
            console.log(level, message);
        }
    }

    this.getAll = function () {
        return entries.slice();
    }
})();

module.exports = myLogger;
