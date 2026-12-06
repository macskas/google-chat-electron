const createFrameChannel = function (parentOrigin) {
    const PREFIX = 'CUSTOM_ELECTRON_MESSAGE,';
    return {
        send: function (lMsg) {
            if (typeof(lMsg) !== 'object') {
                return false;
            }
            lMsg.origin = document.location.origin;
            window.parent.postMessage(PREFIX + JSON.stringify(lMsg), parentOrigin);
            return true;
        },
        listen: function (handler) {
            window.addEventListener('message', function (e) {
                if (!e.data || typeof(e.data) !== 'string' || e.data.indexOf(PREFIX + '{') !== 0)
                    return;
                if (e.source !== window.parent || e.origin !== parentOrigin)
                    return;
                e.preventDefault();
                let cem;
                try {
                    cem = JSON.parse(e.data.substring(PREFIX.length));
                } catch (err) {
                    return;
                }
                if (cem && typeof(cem) === 'object' && typeof(cem.action) === 'string') {
                    handler(cem);
                }
            });
        }
    };
};
