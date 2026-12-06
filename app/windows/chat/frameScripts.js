const fs = require("fs");
const path = require("path");
const myLogger = require("../../logger");

const cache = new Map();

const readScript = function (file) {
    if (!cache.has(file)) {
        try {
            cache.set(file, fs.readFileSync(path.join(__dirname, '../../inject', file), 'utf8'));
        } catch (e) {
            myLogger.add("warn", `cannot read an injected frame script: ${e.message}`);
            cache.set(file, null);
        }
    }
    return cache.get(file);
}

const frameScript = function (name, parentOrigin) {
    const common = readScript('frame.common.js');
    const script = readScript(`preload.${name}.js`);
    if (common === null || script === null) {
        return "";
    }
    return `(function () {\nconst FRAME_PARENT_ORIGIN = ${JSON.stringify(parentOrigin)};\n${common}\n${script}\n})();`;
}

module.exports = { frameScript };
