import { describe, expect, test } from "vitest";
import {
  isDesktopBrowser,
  parseLayoutPreference,
  usesFullScreenLayout,
} from "./layoutMode";

const agents = {
  androidTvBox:
    "Mozilla/5.0 (Linux; Android 14; STB-1000 Build/UP1A.231005.007; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/131.0.6778.135 Mobile Safari/537.36",
  androidPhone:
    "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36",
  androidTablet:
    "Mozilla/5.0 (Linux; Android 13; SM-X710) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
  iPhone:
    "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1",
  iPadOrMac:
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Safari/605.1.15",
  fireTv:
    "Mozilla/5.0 (Linux; Android 9; AFTMM Build/PS7633) AppleWebKit/537.36 (KHTML, like Gecko) Silk/131.0 like Chrome/131.0 Safari/537.36",
  tizenTv:
    "Mozilla/5.0 (SMART-TV; LINUX; Tizen 7.0) AppleWebKit/537.36 (KHTML, like Gecko) 94.0.4606.31/7.0 TV Safari/537.36",
  windowsChrome:
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
  windowsEdge:
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36 Edg/131.0.0.0",
  linuxFirefox: "Mozilla/5.0 (X11; Linux x86_64; rv:133.0) Gecko/20100101 Firefox/133.0",
};

describe("isDesktopBrowser", () => {
  test.each([
    ["an Android TV box that reports a mobile browser", agents.androidTvBox],
    ["an Android phone", agents.androidPhone],
    ["an Android tablet", agents.androidTablet],
    ["an iPhone", agents.iPhone],
    ["a Fire TV", agents.fireTv],
    ["a Tizen TV", agents.tizenTv],
  ])("treats %s as not a desktop", (_, agent) => {
    expect(isDesktopBrowser(agent)).toBe(false);
  });

  test.each([
    ["Chrome on Windows", agents.windowsChrome],
    ["Edge on Windows", agents.windowsEdge],
    ["Firefox on Linux", agents.linuxFirefox],
    ["Safari on a Mac", agents.iPadOrMac],
  ])("treats %s as a desktop", (_, agent) => {
    expect(isDesktopBrowser(agent)).toBe(true);
  });

  test("matches Fire TV model codes only in upper case", () => {
    expect(
      isDesktopBrowser(`${agents.windowsChrome} Draftly/2.0`),
    ).toBe(true);
    expect(
      isDesktopBrowser(`${agents.windowsChrome} AFTKA`),
    ).toBe(false);
  });

  test("treats a Mac with a touch screen as an iPad", () => {
    expect(isDesktopBrowser(agents.iPadOrMac, 5)).toBe(false);
  });
});

describe("usesFullScreenLayout", () => {
  test("follows the device when automatic", () => {
    expect(usesFullScreenLayout("auto", true)).toBe(false);
    expect(usesFullScreenLayout("auto", false)).toBe(true);
  });

  test("lets the setting override the device", () => {
    expect(usesFullScreenLayout("fullscreen", true)).toBe(true);
    expect(usesFullScreenLayout("dialogs", false)).toBe(false);
  });
});

describe("parseLayoutPreference", () => {
  test("keeps a known setting and falls back to automatic", () => {
    expect(parseLayoutPreference("fullscreen")).toBe("fullscreen");
    expect(parseLayoutPreference("dialogs")).toBe("dialogs");
    expect(parseLayoutPreference("auto")).toBe("auto");
    expect(parseLayoutPreference("\"fullscreen\"")).toBe("auto");
    expect(parseLayoutPreference(null)).toBe("auto");
  });
});
