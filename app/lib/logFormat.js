const escapeHtml = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

const RULES = [
    { name: "prefix", re: /^(?:[A-Za-z]+(?:::[A-Za-z]+)+|settings\.modified:)/ },
    { name: "url", re: /(?:https?|file):\/\/[^\s'"<>]*[^\s'"<>.,;:)]/ },
    { name: "kv", re: /\b[\w.]+(?: value)?=(?:"[^"]*"|'[^']*')/ },
    { name: "ok", re: /\b(?:is online|chat loaded|Download complete|back to normal|applied|reloaded|created|updated|done)\b/ },
    { name: "bad", re: /\b(?:is offline|[Ff]ailed|[Cc]annot|[Ee]rror)\b/ },
];

const COMBINED = new RegExp(RULES.map((r) => `(${r.re.source})`).join("|"), "g");

const render = function (name, text) {
    switch (name) {
        case "prefix":
            return `<span class="log-key">${escapeHtml(text)}</span>`;
        case "url":
            return `<span class="log-url">${escapeHtml(text)}</span>`;
        case "kv": {
            const eq = text.indexOf("=");
            return `<span class="log-key">${escapeHtml(text.slice(0, eq + 1))}</span><span class="log-val">${escapeHtml(text.slice(eq + 1))}</span>`;
        }
        default:
            return `<span class="log-${name}">${escapeHtml(text)}</span>`;
    }
}

const formatLogMessage = function (message) {
    if (message === undefined || message === null) {
        return "";
    }
    const text = String(message);
    let html = "";
    let last = 0;
    for (const m of text.matchAll(COMBINED)) {
        const index = m.slice(1).findIndex((g) => g !== undefined);
        html += escapeHtml(text.slice(last, m.index)) + render(RULES[index].name, m[0]);
        last = m.index + m[0].length;
    }
    return html + escapeHtml(text.slice(last));
}

module.exports = { formatLogMessage };
