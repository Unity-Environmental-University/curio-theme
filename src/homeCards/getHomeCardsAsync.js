/**
 * Generates and populates the home card HTML for each module in the course.

 * This function retrieves course module data from `ScaffoldClient.courseData`, processes each module to
 * generate HTML for home cards, and appends the resulting HTML to the container for displaying the cards.
 * It also ensures that images are loaded asynchronously, and URLs are adjusted based on module item data.
 * If there are no valid modules or cards, the function does nothing.

 * @param {Array} data - The data to process, expected to be an array of module objects. If not provided or invalid, the function resolves to `false` and does not proceed.
 * @param {{preloadPromises, getOrigin, getModImgURL}} scaffoldClient - The `ScaffoldClient` object

 * @returns {Promise} - Resolves with `false` if no valid data is provided. Otherwise, it returns a promise that resolves once the home cards are generated and displayed.

 * @throws {Error} - If there is an issue with generating or fetching module data (e.g., missing image URL), an error is logged.
 */

import {renderHomeCardHtml, EAGER_CARD_COUNT, CARD_IMG_WIDTH, CARD_IMG_HEIGHT} from "./renderHomeCardHtmlAsync.js";
import {getHometileImageForMod} from "./getHometileImageForMod.js";
import {filterBadgeClaimModules, filterBadgeEarnModules, sliceModulesOut} from "../toolbox/sliceModulesOut.js";
import {DEFAULT_BADGE_HOME_TILE, DEFAULT_HOME_TILE} from "../config.js";

// Resolved tile image per module, so re-renders (e.g. when progress arrives) keep real images.
const resolvedImages = new Map();
const modKey = (mod) => mod.id ?? mod.position ?? mod.name;

function renderCards(container, modules) {
    const filterResults = sliceModulesOut(modules, {
        claimMods: filterBadgeClaimModules,
        earnMods: filterBadgeEarnModules
    });
    const weeklyMods = filterResults.remaining;
    const {claimMods = [], earnMods = []} = filterResults.removed;

    const ordered = [...weeklyMods, ...claimMods, ...earnMods];
    const render = (mods) => mods.map(mod => renderHomeCardHtml(mod, resolvedImages.get(modKey(mod)), ordered.indexOf(mod)));

    let html = `<div class="row ueu-weekly-modules">${render(weeklyMods).join('\n')}</div>\n`;
    if (claimMods.length > 0) {
        html += `<div class="row ueu-claim-badge-modules">${render(claimMods).join('\n')}</div>\n`;
    }
    if (earnMods.length > 0) {
        html += `<div class="row ueu-earn-badge-modules">${render(earnMods).join('\n')}</div>\n`;
    }
    container.innerHTML = html;
    container.dataset.cbtCardsRendered = "true";

    return [
        ...weeklyMods.map(mod => [mod, DEFAULT_HOME_TILE]),
        ...claimMods.map(mod => [mod, DEFAULT_BADGE_HOME_TILE]),
        ...earnMods.map(mod => [mod, DEFAULT_BADGE_HOME_TILE]),
    ];
}

function showImage(container, mod, url) {
    const cards = Array.from(container.querySelectorAll('.cbt-module-card'));
    cards.forEach((card, index) => {
        if (card.dataset.cbtModKey !== String(modKey(mod))) return;
        const slot = card.querySelector('.cbt-module-card-img');
        if (!slot) return;
        let img = slot.querySelector('img');
        if (!img) {
            img = document.createElement('img');
            img.alt = 'module card image';
            img.width = CARD_IMG_WIDTH;
            img.height = CARD_IMG_HEIGHT;
            if (index < EAGER_CARD_COUNT) {
                img.loading = 'eager';
                img.fetchPriority = 'high';
            } else {
                img.loading = 'lazy';
                img.decoding = 'async';
            }
            slot.appendChild(img);
        }
        const reveal = () => requestAnimationFrame(() => {
            img.classList.add('cbt-img-loaded');
            slot.classList.remove('cbt-img-pending');
        });
        img.addEventListener('load', reveal, {once: true});
        img.addEventListener('error', reveal, {once: true});
        img.src = url;
        if (img.complete && img.naturalWidth > 0) reveal();
    });
}

/**
 * Renders the cards immediately with a skeleton image slot, then fades in the
 * real tile image (or the default, if the module has none) once it has loaded. Does not wait on any other preload.
 */
export const getHomeCardsAsync = async function (scaffoldClient, modules) {
    if (typeof modules !== 'object' || modules === null || modules.length === 0) {
        return Promise.resolve(false);
    }

    try {
        const container = document.querySelector('.cbt-home-cards');
        if (!container || container.querySelector('.cbt-module-card')) {
            return false;
        }

        const entries = renderCards(container, modules);

        entries.forEach(([mod, fallback]) => {
            getHometileImageForMod(mod, fallback)
                .catch(() => fallback)
                .then(url => url || fallback)
                .then(url => {
                    resolvedImages.set(modKey(mod), url);
                    showImage(container, mod, url);
                });
        });
        return true;
    } catch (e) {
        console.log("getHomeCards error - " + e);
        throw(e);
    }
}

/** Re-renders already-drawn cards with updated module data (progress), keeping resolved images. */
export const refreshHomeCards = function (modules) {
    const container = document.querySelector('.cbt-home-cards');
    if (!container || container.dataset.cbtCardsRendered !== "true" || !modules || modules.length === 0) {
        return false;
    }
    renderCards(container, modules);
    return true;
}
