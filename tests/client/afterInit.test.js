/**
 * @jest-environment jsdom
 */
import {afterInit} from "../../src/client/afterInit.js";

const makeClient = () => {
    const client = {
        getCourseID: () => null,
        getPageTitle: () => "",
        displayHomeBtn: jest.fn(),
    };
    afterInit(client);
    client.apiFunctions = jest.fn();
    return client;
};

const bottleneckScripts = () =>
    Array.from(document.head.querySelectorAll("script")).filter((s) => s.src.includes("bottleneck"));

const flush = () => new Promise((r) => setTimeout(r, 0));

describe("afterInit bundled Bottleneck", () => {
    beforeEach(() => {
        document.head.innerHTML = "";
        document.body.innerHTML = "";
        jest.spyOn(console, "log").mockImplementation(() => {});
        jest.spyOn(console, "error").mockImplementation(() => {});
    });

    afterEach(() => {
        jest.restoreAllMocks();
    });

    test("limiter is available without loading any script", async () => {
        const client = makeClient();
        await client.initBottleneck();
        expect(client.limiter).toBeInstanceOf(global.Bottleneck);
        expect(bottleneckScripts()).toHaveLength(0);
    });

    test("initBottleneck is idempotent", async () => {
        const client = makeClient();
        await client.initBottleneck();
        const first = client.limiter;
        await client.initBottleneck();
        expect(client.limiter).toBe(first);
    });

    test("limiter schedules work", async () => {
        const client = makeClient();
        await client.initBottleneck();
        await expect(client.limiter.schedule(() => Promise.resolve(42))).resolves.toBe(42);
    });

    test("interactiveSetup passes the client to apiFunctions", async () => {
        const client = makeClient();
        client.getCourseID = () => "123";
        client.fetchResults = jest.fn(() => Promise.resolve());

        client.interactiveSetup();
        await flush();

        expect(client.apiFunctions).toHaveBeenCalledTimes(1);
        expect(client.apiFunctions).toHaveBeenCalledWith(client);
    });
});
