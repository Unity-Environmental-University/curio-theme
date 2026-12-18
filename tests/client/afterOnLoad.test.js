/**
 * @jest-environment jsdom
 */
import {afterOnLoad} from "../../src/client/afterOnLoad.js";

const flush = () => new Promise((r) => setTimeout(r, 0));

describe("afterOnLoad interactive setup", () => {
    let client;

    beforeEach(() => {
        document.body.innerHTML = "";
        client = {interactiveSetup: jest.fn()};
    });

    test("starts immediately when the content is already on the page", () => {
        document.body.innerHTML = '<div class="user_content"></div>';
        afterOnLoad(client);
        expect(client.interactiveSetup).toHaveBeenCalledTimes(1);
    });

    test("starts as soon as the content is added, without waiting for a timer", async () => {
        afterOnLoad(client);
        expect(client.interactiveSetup).not.toHaveBeenCalled();

        document.body.insertAdjacentHTML("beforeend", '<div class="user_content"></div>');
        await flush();

        expect(client.interactiveSetup).toHaveBeenCalledTimes(1);
    });

    test("runs only once even if more nodes arrive afterwards", async () => {
        afterOnLoad(client);
        document.body.insertAdjacentHTML("beforeend", '<div id="quiz_show"></div>');
        await flush();
        document.body.insertAdjacentHTML("beforeend", "<p>more</p>");
        await flush();
        expect(client.interactiveSetup).toHaveBeenCalledTimes(1);
    });

    test("gives up after 10 seconds", async () => {
        jest.useFakeTimers();
        afterOnLoad(client);
        jest.advanceTimersByTime(10001);
        jest.useRealTimers();
        document.body.insertAdjacentHTML("beforeend", '<div class="user_content"></div>');
        await flush();
        expect(client.interactiveSetup).not.toHaveBeenCalled();
    });
});

describe("afterOnLoad lead images", () => {
    test("first two images lose loading=lazy and get fetchpriority=high; later ones are untouched", () => {
        document.body.innerHTML = '<div class="user_content">' +
            '<img id="a" loading="lazy"><img id="b" loading="lazy"><img id="c" loading="lazy"></div>';
        afterOnLoad({interactiveSetup: jest.fn()});
        const [a, b, c] = ["a", "b", "c"].map(id => document.getElementById(id));
        expect(a.hasAttribute("loading")).toBe(false);
        expect(a.getAttribute("fetchpriority")).toBe("high");
        expect(b.hasAttribute("loading")).toBe(false);
        expect(b.getAttribute("fetchpriority")).toBe("high");
        expect(c.getAttribute("loading")).toBe("lazy");
        expect(c.hasAttribute("fetchpriority")).toBe(false);
    });
});
