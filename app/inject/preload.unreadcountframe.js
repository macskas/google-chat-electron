(function() {
    if (window._unreadCountLoaded) {
        return false;
    }
    const channel = createFrameChannel(FRAME_PARENT_ORIGIN);
    window._unreadCountLoaded = true;
    let uinterval;
    let unreadCount = -1;
    let unreadCountSupported = false;



    const recalculateUnreadCount = function () {
        const sectionList = document.querySelectorAll('DIV[data-section-type]');
        if (!sectionList.length) {
            if (unreadCountSupported) {
                channel.send({ 'action': 'unreadcount.support.disabled' });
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
            channel.send({ 'action': 'unreadcount.support.enabled' });
            unreadCountSupported = true;
        }

        if (tmp_unreadCount !== unreadCount) {
            unreadCount = tmp_unreadCount;
            channel.send({ 'action': 'unreadcount.changed', 'count': unreadCount });
        }
    }

    const _init = function () {
        channel.listen(function (cem) {
            if (cem.action === 'unreadcount.request') {
                recalculateUnreadCount();
            }
        });

        console.log("preload.unreadcountframe.js loaded in " + window.location.origin + ".");
        channel.send({ 'action': 'frame.loaded.unreadcount' });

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
