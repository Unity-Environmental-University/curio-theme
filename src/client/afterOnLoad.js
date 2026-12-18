import {hydrateSyllabus} from "../toolbox/hydrateSyllabus.js";

export const afterOnLoad = (scaffoldClient) => {
    if (!/^\/courses\/\d+\/gradebook/.test(window.location.pathname) && !/^\/courses\/\d+\/assignment/.test(window.location.pathname) && !/\/edit$/.test(window.location.pathname)) {
        document.body.classList.remove('full-width');
    }

    // Only start to load the interactivity while the content page is loaded
    if (!document.querySelector(".user_content, #quiz_show")) {
        // mobile - if (document.querySelector('#content'))
        const contentLoadInterval = window.setInterval(function () {
            if (document.querySelector(".user_content, #quiz_show")) {
                // mobile - if (document.querySelector('#content'))
                window.clearInterval(contentLoadInterval);
                scaffoldClient.interactiveSetup();
            }
        }, 500);
        window.setTimeout(function () {
            window.clearInterval(contentLoadInterval);
        }, 10000);
    } else {
        scaffoldClient.interactiveSetup();
    }

    if (window.location.pathname.toLowerCase().includes("/syllabus")) {
        hydrateSyllabus();
    }
};
