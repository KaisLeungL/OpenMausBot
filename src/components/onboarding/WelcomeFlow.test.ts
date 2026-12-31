// @vitest-environment happy-dom
import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { introStaged, stageIntro } from "@/lib/default-bot";
import { setLocale } from "@/lib/i18n";
import { WHATS_NEW_COVERS, WHATS_NEW_NOTICE } from "@/lib/notices";
import { EMPTY_ONBOARDING, MET_CHIEF_HINT, WELCOME_VERSION } from "@/lib/onboarding";
import type { InstanceInfo } from "@/state/store";

const f = vi.hoisted(() => ({ state: {} as Record<string, unknown>, dispatch: vi.fn(), api: vi.fn(), onDone: vi.fn(), track: vi.fn(),
  checks: [] as string[], check: (): Promise<object> => Promise.resolve({ ok: true }), usageData: vi.fn(), refreshInstances: vi.fn(async () => {}) }));
vi.mock("@/state/store", () => ({ useStore: () => ({ state: f.state, dispatch: f.dispatch, refreshInstances: f.refreshInstances, refreshModels: async () => {} }), api: f.api, ApiError: class extends Error {} }));
vi.mock("@/state/api", () => ({ api: f.api }));
vi.mock("@/lib/analytics", () => ({ track: f.track, setEmailGateDone: vi.fn(), emailGateDone: () => false, setAnalyticsEnabled: f.usageData }));
vi.mock("@/components/Avatar", () => ({ BotAvatar: () => null, MausAvatar: () => null }));
vi.mock("@/components/EngineSetup", async (original) => {
  const { createElement: h } = await import("react");
  return { ...(await original<typeof import("@/components/EngineSetup")>()),
    EngineSetup: ({ instance }: { instance: InstanceInfo }) => h("div", { "data-engine-setup": instance.instanceId }) };
});
vi.mock("@/lib/default-bot", async (original) => ({ ...(await original<typeof import("@/lib/default-bot")>()), useViewerEmail: () => null }));
vi.mock("@/components/OllamaServer", () => ({ OllamaServer: () => null }));
const { WelcomeFlow } = await import("./WelcomeFlow");

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
const claude = (ready: boolean, aiTest?: InstanceInfo["aiTest"]): InstanceInfo => ({
  instanceId: "claude", driverKind: "claudeAgent", displayName: "Claude", install: { docsUrl: "https://example.test" },
  snapshot: { state: ready ? "available" : "unavailable", authenticated: ready }, models: { default: "m", options: [] }, ...(aiTest ? { aiTest } : {}),
});
const local = (): InstanceInfo => ({ ...claude(true), instanceId: "local", displayName: "Ollama", serverKind: "ollama" });
const signIn = (): InstanceInfo => ({ ...claude(false), snapshot: { state: "available", authenticated: false }, authentication: { method: "paste-code" } } as InstanceInfo);
const maus = { id: "maus", threadId: "t", name: "MausBot", title: "", description: "", notifications: true, color: "chrome", unread: false,
  modelSelection: { instanceId: "local", model: "m" }, messages: [], defaultBot: {}, chiefOfStaff: true };
const whatsNew = [WHATS_NEW_NOTICE, ...WHATS_NEW_COVERS];

let host: HTMLDivElement, root: Root;
const text = () => host.textContent ?? "";
const button = (label: string) => [...host.querySelectorAll("button")].find((node) => node.textContent === label);
const press = async (label: string) => { await act(async () => { button(label)!.click(); }); };
const key = async (name: string) => {
  const screen = host.querySelector<HTMLElement>("[data-welcome]")!;
  await act(async () => { screen.dispatchEvent(new KeyboardEvent("keydown", { key: name, bubbles: true })); });
};
const show = async (extra: Record<string, unknown> = {}) => {
  await act(async () => { root.render(createElement(WelcomeFlow, { onDone: f.onDone, ...extra })); });
};
const saved = () => f.api.mock.calls.filter(([path, init]) => path === "/api/config" && init?.method === "PUT").map(([, init]) => JSON.parse(init.body));
const completed = () => f.track.mock.calls.filter(([event]) => event === "onboarding_completed").map(([, props]) => props);

beforeEach(() => {
  setLocale("en");
  localStorage.clear();
  sessionStorage.clear();
  f.dispatch.mockReset();
  f.onDone.mockReset();
  f.track.mockReset();
  f.api.mockReset();
  f.usageData.mockReset();
  f.checks = [];
  f.check = () => Promise.resolve({ ok: true });
  f.api.mockImplementation(async (path: string, init?: { body?: string }) => {
    if (path.endsWith("/check")) { f.checks.push(path); return f.check(); }
    return path === "/api/instances" ? { instances: f.state.instances } : JSON.parse(init?.body ?? "{}");
  });
  f.state = { instances: [local()], config: { onboarding: EMPTY_ONBOARDING, profile: { name: "" } }, bots: [maus], groups: [], hydrated: true, cloudAdd: null };
  stageIntro(null);
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
});
afterEach(async () => {
  await act(async () => root.unmount());
  host.remove();
  vi.unstubAllGlobals();
});

describe("a new install with an AI working", () => {
  it("asks for a goal without calling the AI and allows starting with just MausBot", async () => {
    await show();
    for (const gone of ["Meet MausBot", "Next", "Introducing your Chief of Staff", "Create Chief of Staff", "Hand off any task"]) expect(text()).not.toContain(gone);
    expect(host.querySelector("[data-goal]")).toBeNull();
    expect(button("使用 Ollama")).toBeDefined();
    expect(f.api).not.toHaveBeenCalled();
    await press("使用 Ollama");
    expect(host.querySelectorAll("[data-goal]")).toHaveLength(4);
    expect(host.querySelector("[data-goa-example]")).toBeNull();
    expect(f.onDone).not.toHaveBeenCalled();
    await press("Start with a chat instead");
    expect(f.onDone).toHaveBeenCalledExactlyOnceWith("maus");
    expect(f.dispatch).toHaveBeenCalledWith({ type: "updateBot", botId: "maus", patch: { welcomed: true } });
    expect(introStaged("maus"), "its first messages arrive one at a time").toBe(true);
    expect(f.checks, "nothing is sent to the AI").toEqual([]);
    expect(completed()).toEqual([{ reason: "completed", at: "meet", replay: false }]);
    await act(async () => {});
    expect(saved()).toEqual([{ onboarding: expect.objectContaining({ version: WELCOME_VERSION, hintsSeen: [MET_CHIEF_HINT, ...whatsNew] }) }]);
  });

  it("忽略旧云账号，只允许在欢迎页选择本机模型", async () => {
    f.state.instances = [claude(true), local()];
    await show();
    expect(text()).not.toContain("Claude");
    await press("使用 Ollama");
    expect(f.checks).toEqual([]);
    expect(host.querySelectorAll("[data-goal]")).toHaveLength(4);
  });

  it.each(["business", "app", "life", "money"])("creates two bots and starts %s exactly once", async (goal) => {
    const posts: { path: string; body: any }[] = [];
    f.api.mockImplementation(async (path: string, init: { body: string }) => {
      const body = JSON.parse(init.body);
      posts.push({ path, body });
      if (path === "/api/bots") return { bot: body };
      if (path === "/api/groups") return { group: { ...body, id: "room", threadId: "topic" } };
      return {};
    });
    await show();
    await press("使用 Ollama");
    const pick = host.querySelector<HTMLButtonElement>(`[data-goal="${goal}"]`)!;
    await act(async () => { pick.click(); pick.click(); });
    expect(posts.slice(0, 4).map(({ path }) => path)).toEqual(["/api/bots", "/api/bots", "/api/groups", "/api/groups/room/messages"]);
    const ids = posts.slice(0, 2).map(({ body }) => body.id);
    expect(new Set(ids).size).toBe(2);
    expect(posts[2]!.body.memberIds).toEqual(ids);
    expect(posts[3]!.body).toMatchObject({ mentions: ids, threadId: "topic" });
    for (const { body } of posts.slice(0, 2)) {
      expect(body.modelSelection).toEqual({ instanceId: "local", model: "m" });
      expect(posts[3]!.body.text).toContain(body.name);
    }
    expect(f.onDone).toHaveBeenCalledExactlyOnceWith("room");
    expect(introStaged("maus")).toBe(false);
  });

  it("does not send to a paused teammate on retry", async () => {
    const bots: { id: string }[] = [];
    f.api.mockImplementation(async (path: string, init: { body?: string }) => {
      if (path === "/api/bots") {
        const bot = JSON.parse(init.body!);
        bots.push(bot);
        return { bot, paused: bots.length === 1 };
      }
      if (path === "/api/bots?messages=0") return { bots, groups: [] };
      return {};
    });
    await show();
    await press("使用 Ollama");
    await act(async () => host.querySelector<HTMLButtonElement>("[data-goal]")!.click());
    await press("Try again");
    expect(text()).toContain("A new bot is paused");
    expect(bots).toHaveLength(2);
    expect(f.api.mock.calls.some(([path]) => path === "/api/groups")).toBe(false);
  });

  it("recovers a lost send response without making a second team or a new send ID", async () => {
    const bots: { id: string }[] = [];
    const sends: string[] = [];
    const room = { id: "r", threadId: "t", memberIds: [] as string[] };
    f.api.mockImplementation(async (path: string, init: { body?: string }) => {
      const body = JSON.parse(init.body ?? "{}");
      if (path === "/api/bots") { bots.push(body); return { bot: body }; }
      if (path === "/api/groups") { room.memberIds = body.memberIds; return { group: room }; }
      if (path === "/api/bots?messages=0") return { bots, groups: [room] };
      if (path.endsWith("/messages")) {
        sends.push(body.sendId);
        if (sends.length === 1) throw new Error("Connection lost");
      }
      return {};
    });
    await show();
    await press("使用 Ollama");
    await act(async () => host.querySelector<HTMLButtonElement>("[data-goal]")!.click());
    expect(f.onDone).not.toHaveBeenCalled();
    expect(text()).toContain("Connection lost");
    await press("Try again");
    expect(bots).toHaveLength(2);
    expect(sends).toEqual([expect.any(String), sends[0]]);
    expect(f.dispatch.mock.calls.filter(([a]) => a.type === "groupPatched")).toHaveLength(2);
    expect(f.onDone).toHaveBeenCalledExactlyOnceWith("r");
  });

  it("makes MausBot the Chief where there is none, and puts it back in the sidebar", async () => {
    f.state = { ...f.state, bots: [{ ...maus, chiefOfStaff: false, sidebarHidden: true }] };
    await show();
    await key("Escape");
    expect(f.dispatch).toHaveBeenCalledWith({ type: "updateBot", botId: "maus", patch: { welcomed: true, sidebarHidden: false, chiefOfStaff: true } });
  });

  it("waits for the bots, the AIs and who is signed in before it decides anything", async () => {
    f.state = { ...f.state, hydrated: false };
    await show();
    f.state = { ...f.state, hydrated: true, instances: [] };
    await show();
    expect(f.onDone).not.toHaveBeenCalled();
    expect(host.querySelector("[data-welcome]")?.getAttribute("data-welcome"), "an empty cover while it waits").toBe("waiting");
    f.state = { ...f.state, instances: [local()] };
    await show();
    await press("使用 Ollama");
    await press("Start with a chat instead");
    expect(f.onDone).toHaveBeenCalledExactlyOnceWith("maus");
  });

  it("opens the chat that is there where MausBot met the person already, another bot is the Chief, or there is no MausBot", async () => {
    for (const bots of [[{ ...maus, welcomed: true }], [{ ...maus, chiefOfStaff: false }, { ...maus, id: "research", defaultBot: undefined, chiefOfStaff: true }], []]) {
      f.onDone.mockReset();
      f.dispatch.mockReset();
      f.state = { ...f.state, bots };
      await act(async () => root.unmount());
      root = createRoot(host);
      await show();
      expect(f.onDone).toHaveBeenCalledExactlyOnceWith(null);
      expect(f.dispatch).not.toHaveBeenCalledWith(expect.objectContaining({ type: "updateBot" }));
    }
  });
});

describe("What's new", () => {
  it("counts as seen for someone new, here, in this browser and on this desktop: the first reply is theirs", async () => {
    const seen = vi.fn(async (_id: string) => {});
    vi.stubGlobal("ogb", { remoteClient: { active: false }, desktopNotices: { seen } });
    await show();
    await press("使用 Ollama");
    await press("Start with a chat instead");
    await act(async () => {});
    expect(saved().find((patch) => patch.onboarding).onboarding.hintsSeen).toEqual([MET_CHIEF_HINT, ...whatsNew]);
    expect(whatsNew.map((id) => localStorage.getItem(id))).toEqual(whatsNew.map(() => "1"));
    expect(seen.mock.calls.map(([id]) => id)).toEqual(whatsNew);
  });

  it("stays for someone who used an earlier version: a welcome finished before, or a reply had already", async () => {
    f.state = { ...f.state, config: { onboarding: { ...EMPTY_ONBOARDING, completedAt: "2026-09-01T00:00:00.000Z", version: WELCOME_VERSION - 1 } } };
    await show();
    await act(async () => {});
    expect(saved()[0].onboarding.hintsSeen).toEqual([MET_CHIEF_HINT]);
    expect(localStorage.getItem(WHATS_NEW_NOTICE)).toBeNull();

    f.api.mockClear();
    f.state = { ...f.state, config: { onboarding: EMPTY_ONBOARDING }, bots: [{ ...maus, tasks: [{ threadId: "t", title: "", createdAt: 1, usage: { turns: 2 } }] }] };
    await act(async () => root.unmount());
    root = createRoot(host);
    await show();
    await act(async () => {});
    expect(saved()[0].onboarding.hintsSeen).toEqual([MET_CHIEF_HINT]);
    expect(localStorage.getItem(WHATS_NEW_NOTICE)).toBeNull();
  });
});

it("本机版不显示使用统计授权，也不保存授权结果", async () => {
  f.state = { ...f.state, instances: [signIn()] };
  await show();
  expect(host.querySelector("[data-welcome-usage-data]")).toBeNull();
  await press("稍后设置");
  expect(f.usageData).not.toHaveBeenCalled();
  expect(saved().filter((patch) => patch.privacy)).toEqual([]);
});

describe("with no AI working yet", () => {
  it("未连接时展示本机配置，不触发第三方登录或安装", async () => {
    f.state = { ...f.state, instances: [signIn()] };
    await show();
    expect(text()).toContain("MausBot 本机版");
    expect(text()).toContain("Ollama");
    expect(text()).not.toMatch(/Claude|ChatGPT|OpenCode/);
    expect(f.checks).toEqual([]);
    await key("Escape");
    expect(f.onDone).toHaveBeenCalledExactlyOnceWith("maus");
  });

  it("Set up later lands in MausBot's chat as well", async () => {
    f.state = { ...f.state, instances: [signIn()] };
    await show();
    await press("稍后设置");
    expect(f.onDone).toHaveBeenCalledExactlyOnceWith("maus");
    expect(introStaged("maus")).toBe(true);
    expect(completed()).toEqual([{ reason: "skipped", at: "meet", replay: false }]);
    expect(saved().some((patch) => patch.onboarding?.hintsSeen.includes("first-goal-later"))).toBe(true);
  });

  it("keeps the original onboarding completion when someone connects later", async () => {
    f.state = { ...f.state, config: { onboarding: { ...EMPTY_ONBOARDING, completedAt: "2026-12-10", hintsSeen: ["first-goal-later"] } } };
    await show({ deferred: true });
    await press("Start with a chat instead");
    expect(saved()).toEqual([{ onboarding: { hintsSeen: ["first-goal-later", "first-goal-done"] } }]);
    expect(completed()).toEqual([]);
  });

});

describe("a hosted place's admin", () => {
  it("goes straight to the team's chat: the organization provides the AI and the Chief, and nothing is tested", async () => {
    f.state = { ...f.state, instances: [] };
    await show({ hosted: true });
    expect(f.onDone).toHaveBeenCalledExactlyOnceWith(null);
    expect(f.dispatch).not.toHaveBeenCalledWith(expect.objectContaining({ type: "updateBot" }));
    expect(f.checks).toEqual([]);
  });
});
