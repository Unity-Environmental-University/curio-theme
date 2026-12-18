import {getCourseId} from "../client/hooks/useDocInfo.js";
import {fetchStatus} from "../client/fetchStatus.js";
import {getCsrfToken} from "./getCsrfToken.js";
import {DEFAULT_HOME_TILE} from "../config.js";

const DEFAULT_IMG_URL = DEFAULT_HOME_TILE;


const TILE_SEARCH_TERM = "hometile";
const PER_PAGE = 100;

// One in-flight/settled lookup per course: display_name -> file id.
const tileMapCache = new Map();

async function fetchTileMap(origin, courseId) {
    const map = new Map();
    let url = origin + "/api/v1/courses/" + courseId + "/files?per_page=" + PER_PAGE +
        "&content_types[]=image&search_term=" + TILE_SEARCH_TERM;
    while (url) {
        const res = await fetch(url, {
            method: 'GET',
            credentials: 'include',
            headers: {
                "Accept": "application/json",
                "X-CSRF-Token": getCsrfToken()
            }
        }).then(fetchStatus);
        const files = await res.json();
        for (const file of files) {
            map.set(file.display_name, file.id);
        }
        const link = res.headers && res.headers.get ? res.headers.get("Link") : null;
        const next = link && link.split(",").find(part => /rel="next"/.test(part));
        const match = next && next.match(/<([^>]+)>/);
        url = match ? match[1] : null;
    }
    return map;
}

function getTileMap(origin, courseId) {
    const key = origin + "|" + courseId;
    if (!tileMapCache.has(key)) {
        const p = fetchTileMap(origin, courseId);
        // Don't cache failures, so a later call can retry.
        p.catch(() => tileMapCache.delete(key));
        tileMapCache.set(key, p);
    }
    return tileMapCache.get(key);
}

export const getModImgUrl = async function (filename, defaultImgUrl = DEFAULT_IMG_URL) {
    const origin = document.location.origin;
    const courseId = getCourseId();
    try {
        const map = await getTileMap(origin, courseId);
        const id = map.get(filename + ".png") ?? map.get(filename + ".jpg");
        return id !== undefined
            ? origin + "/courses/" + courseId + "/files/" + id + "/preview"
            : defaultImgUrl;
    } catch (error) {
        console.log('getModImgURL request failed' + error);
        throw defaultImgUrl;
    }

    function console2(message) {
        let console = document.getElementById("console2");
        if ( courseId == "3829777") {
            if (!console) {
                console = createConsole();
            }
            console.innerHTML = message;
        }

        function createConsole() {
            let targetNode = document.querySelector('.cbt-footer-container').parentNode;
            let elem = document.createElement("div");
            elem.id = "console2";
            applyStyle(elem);
            targetNode.insertBefore(elem, document.querySelector('.cbt-footer-container'));
            return elem;
        }

        function applyStyle(elem) {
            elem.style.position = "fixed";
            elem.style.top = "0";
            elem.style.left = "0";
            elem.style.width = "100vw";
            elem.style.height = "100vh";
            elem.style.background = "rgba(255,255,255,0.3)";
            elem.style.color = "#000";
            elem.style.zIndex = "2000";
        }
    }
};