import {createScaffoldClient} from "../../src/client/createScaffoldClient.js";
import {createScaffoldClientMobile} from "../../src/client/createScaffoldClientMobile.js";

describe.each([
    ["web", createScaffoldClient],
    ["mobile", createScaffoldClientMobile],
])("%s course with no visible modules", (_, createClient) => {
    let client;

    beforeEach(() => {
        jest.spyOn(console, "log").mockImplementation(() => {});
        global.Bottleneck = class {};
        client = createClient({});
        client.getCourseID = () => null;
        client.options.afterInit(client);
        client.fetchResults = jest.fn().mockResolvedValue([]);
    });

    afterEach(() => {
        delete global.Bottleneck;
        document.body.innerHTML = "";
        jest.restoreAllMocks();
    });

    test("does not block rubric and discussion controls after an empty preload", async () => {
        document.body.innerHTML = '<div class="cbt-rubric-btn"></div><div class="cbt-course-progress"></div>';
        client.courseData.currentItem = {type: "Discussion", id: 42};
        client.snippetCopy = jest.fn();
        client.displayRubric = jest.fn();
        client.initMarkableDiscussion = jest.fn();
        client.apiFunctions(client);
        await new Promise(resolve => setTimeout(resolve, 0));

        expect(client.displayRubric).toHaveBeenCalledTimes(1);
        expect(client.initMarkableDiscussion).toHaveBeenCalledTimes(1);
        expect(client.fetchResults).not.toHaveBeenCalled();
        expect(document.body.textContent).not.toContain("NaN");
    });

    test("waits for a discussion outside the module list before initializing its controls", async () => {
        let finishLookup;
        client.fetchResults.mockImplementation((url, saveItem) => new Promise(resolve => {
            finishLookup = () => resolve(saveItem([{id: 42}]));
        }));
        client.snippetCopy = jest.fn();
        client.initMarkableDiscussion = jest.fn();
        client.courseData.modules = [{state: "completed", items: []}];
        client.preloadPromises.push(Promise.resolve().then(() => client.courseData.saveCurrentModule([])));
        client.apiFunctions(client);

        await new Promise(resolve => setTimeout(resolve, 0));
        expect(client.initMarkableDiscussion).not.toHaveBeenCalled();
        finishLookup();
        await new Promise(resolve => setTimeout(resolve, 0));
        expect(client.initMarkableDiscussion).toHaveBeenCalledTimes(1);
    });

    test("reports no continuation when no modules are visible", async () => {
        await expect(client.getContinueItem()).resolves.toBeNull();
    });

    test("still computes progress for visible modules", async () => {
        client.courseData.modules = [{state: "completed", items: [{id: 1}]}];
        const modules = await client.getModItemsProgress({});
        expect(modules[0].task_progress).toBe("1/1");
    });
});
