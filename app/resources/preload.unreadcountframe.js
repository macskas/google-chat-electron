(function() {
    if (window._unreadCountLoaded) {
        return false;
    }
    const mParentOrigin = '{PARENT_ORIGIN}';
    window._unreadCountLoaded = true;
    let uinterval;
    let unreadCount = -1;
    let unreadCountSupported = false;


    const _sendParentMessage = function (lMsg) {
        if (mParentOrigin.indexOf('PARENT_ORIGIN') !== -1) {
            return false;
        }
        if (typeof(lMsg) !== 'object') {
            return false;
        }
        lMsg.origin = document.location.origin;
        window.parent.postMessage('CUSTOM_ELECTRON_MESSAGE,' + JSON.stringify(lMsg), mParentOrigin);
    }

    const recalculateUnreadCount = function () {
        const sectionList = document.querySelectorAll('DIV[data-section-type]');
        if (!sectionList.length) {
            if (unreadCountSupported) {
                _sendParentMessage({ 'action': 'unreadcount.support.disabled' });
                unreadCountSupported = false;
            }
            return false;
        }
        let tmp_unreadCount = 0;
        for (let i=0; i<sectionList.length; i++) {
            const currentSection = sectionList[i];
            if (currentSection.getAttribute('data-section-type') === "10") {
                continue;
            }
            const aria_labels = currentSection.querySelectorAll('DIV[aria-label]:not([aria-label=""])');
            for (let j=0; j<aria_labels.length; j++) {
                const currentLabel = aria_labels[j];
                if (currentLabel.textContent.trim().match(/^[0-9]+$/)) {
                    const luc = parseInt(currentLabel.textContent, 10);
                    if (luc >= 0) {
                        tmp_unreadCount += luc;
                        break;
                    }
                }
            }
        }
        if (!unreadCountSupported) {
            _sendParentMessage({ 'action': 'unreadcount.support.enabled' });
            unreadCountSupported = true;
        }

        if (tmp_unreadCount !== unreadCount) {
            unreadCount = tmp_unreadCount;
            _sendParentMessage({ 'action': 'unreadcount.changed', 'count': unreadCount });
        }
    }

    const _init = function () {
        window.addEventListener('message', function (e) {
            if (!e.data || typeof(e.data) !== 'string' || e.data.length < 25)
                return false;
            if (e.source !== window.parent || e.origin !== mParentOrigin)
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

            if (!cem.hasOwnProperty('action'))
                return false;

            console.log(`CEM(unreadcount,${document.location.origin})`, cem);
            if (cem.action === 'unreadcount.request') {
                recalculateUnreadCount();
            }

            if (cem.action === 'origin.set' && cem.hasOwnProperty('url') && typeof(cem.url) === 'string') {
                console.log("origin.set", cem.url);
            }
        });

        console.log("preload.unreadcountframe.js loaded in " + window.location.origin + ".");
        _sendParentMessage({ 'action': 'frame.loaded.unreadcount' });

        recalculateUnreadCount();
        if (uinterval) {
            clearInterval(uinterval);
            uinterval = false;
        }
        uinterval = setInterval(function () {
            recalculateUnreadCount();
        }, 10000);
    }

    _init();
})();
