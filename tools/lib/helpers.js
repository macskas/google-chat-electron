const { spawn } = require('node:child_process');
const net = require('node:net');

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const freePorts = async (count) => {
    const servers = await Promise.all(Array.from({ length: count }, () => new Promise((resolve) => {
        const s = net.createServer().listen(0, '127.0.0.1', () => resolve(s));
    })));
    const ports = servers.map((s) => s.address().port);
    await Promise.all(servers.map((s) => new Promise((resolve) => s.close(resolve))));
    return ports;
};

const freePort = async () => (await freePorts(1))[0];

const waitFor = async (fn, ms = 15000) => {
    const end = Date.now() + ms;
    let lastError = null;
    for (;;) {
        try {
            const v = await fn();
            if (v) return v;
        } catch (e) {
            lastError = e;
        }
        if (Date.now() > end) throw new Error(lastError ? `timeout, last error: ${lastError.message}` : 'timeout');
        await sleep(100);
    }
};

const portOpen = (port) => new Promise((resolve) => {
    const s = net.createConnection(port, '127.0.0.1');
    s.once('connect', () => { s.destroy(); resolve(true); });
    s.once('error', () => resolve(false));
});

const run = (cmd, args, env = {}) => new Promise((resolve) => {
    const c = spawn(cmd, args, { env: { ...process.env, ...env }, stdio: ['ignore', 'pipe', 'pipe'] });
    let err = '';
    c.stderr.on('data', (d) => { err += d; });
    c.on('close', (code) => resolve({ code, err }));
});

const devtools = async (port, filter) => {
    const target = await waitFor(async () => {
        try {
            const list = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
            return list.find(filter);
        } catch (e) {
            return null;
        }
    }, 30000);
    const ws = new WebSocket(target.webSocketDebuggerUrl);
    await new Promise((r) => ws.addEventListener('open', r, { once: true }));
    let id = 0;
    const waiting = new Map();
    ws.addEventListener('message', (m) => {
        const msg = JSON.parse(m.data);
        if (waiting.has(msg.id)) {
            waiting.get(msg.id)(msg);
            waiting.delete(msg.id);
        }
    });
    const send = (method, params = {}) => new Promise((resolve, reject) => {
        const n = ++id;
        const timer = setTimeout(() => {
            waiting.delete(n);
            reject(new Error(`DevTools ${method} got no answer in 15s`));
        }, 15000);
        waiting.set(n, (msg) => {
            clearTimeout(timer);
            resolve(msg);
        });
        ws.send(JSON.stringify({ id: n, method, params }));
    });
    const evaluate = async (expression) => {
        const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true, includeCommandLineAPI: true });
        if (r.error) throw new Error(`DevTools Runtime.evaluate: ${r.error.message}`);
        if (r.result.exceptionDetails) throw new Error(JSON.stringify(r.result.exceptionDetails));
        return r.result.result.value;
    };
    return { send, evaluate, close: () => ws.close() };
};

module.exports = { sleep, freePort, freePorts, waitFor, portOpen, run, devtools };
