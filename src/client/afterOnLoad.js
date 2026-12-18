import {hydrateSyllabus} from "../toolbox/hydrateSyllabus.js";

// The first image or two are likely the largest paint: make sure they are not deferred and fetch first.
const LEAD_IMAGE_COUNT = 2;
const prioritizeLeadImages = () => {
    Array.from(document.querySelectorAll(".user_content img"))
        .filter(img => !img.closest(".cbt-home-cards"))
        .slice(0, LEAD_IMAGE_COUNT)
        .forEach(img => {
            if (img.getAttribute("loading") === "lazy") img.removeAttribute("loading");
            img.setAttribute("fetchpriority", "high");
        });
};

export const afterOnLoad = (scaffoldClient) => {
    if (!/^\/courses\/\d+\/gradebook/.test(window.location.pathname) && !/^\/courses\/\d+\/assignment/.test(window.location.pathname) && !/\/edit$/.test(window.location.pathname)) {
        document.body.classList.remove('full-width');
    }

    // Only start to load the interactivity once the content page is loaded.
    // Start immediately if it is already there; otherwise start the moment it is added to the DOM.
    const CONTENT_SELECTOR = ".user_content, #quiz_show";
    if (document.querySelector(CONTENT_SELECTOR)) {
        prioritizeLeadImages();
        scaffoldClient.interactiveSetup();
    } else {
        const observer = new MutationObserver(function () {
            if (document.querySelector(CONTENT_SELECTOR)) {
                observer.disconnect();
                window.clearTimeout(giveUp);
                prioritizeLeadImages();
                scaffoldClient.interactiveSetup();
            }
        });
        const giveUp = window.setTimeout(function () {
            observer.disconnect();
        }, 10000);
        observer.observe(document.documentElement, {childList: true, subtree: true});
    }

    if (window.location.pathname.toLowerCase().includes("/syllabus")) {
        hydrateSyllabus();
    }
};
