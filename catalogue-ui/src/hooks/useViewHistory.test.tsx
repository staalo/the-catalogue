import { StrictMode, useState } from "react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { render } from "vitest-browser-react";
import { useViewHistory } from "./useViewHistory";

/**
 * A stand-in for the browser history. history.go() is asynchronous in a browser, so
 * calls wait in `pending` until the test lands them, one popstate at a time.
 */
class FakeHistory {
  entries: unknown[] = [null];
  index = 0;
  pending: number[] = [];

  get state() {
    return this.entries[this.index];
  }

  pushState = vi.fn((state: unknown) => {
    this.entries = [...this.entries.slice(0, this.index + 1), state];
    this.index += 1;
  });

  replaceState = vi.fn((state: unknown) => {
    this.entries[this.index] = state;
  });

  go = vi.fn((delta: number) => {
    this.pending.push(delta);
  });

  /** Delivers the oldest history.go() of the app. */
  land() {
    const delta = this.pending.shift();
    if (delta === undefined) {
      throw new Error("No history.go() is waiting");
    }
    this.move(delta);
  }

  /** The browser's or the remote's Back and Forward buttons. */
  back() {
    this.move(-1);
  }

  forward() {
    this.move(1);
  }

  views() {
    return (this.state as { catalogueViews?: string[] } | null)?.catalogueViews ?? [];
  }

  private move(delta: number) {
    this.index = Math.min(Math.max(this.index + delta, 0), this.entries.length - 1);
    window.dispatchEvent(new PopStateEvent("popstate", { state: this.state }));
  }
}

let fake: FakeHistory;
let setViews: (views: string[]) => void;

function Harness() {
  const [views, set] = useState<string[]>([]);
  setViews = set;
  useViewHistory(views, set);
  return <p data-testid="views">{views.length > 0 ? views.join(" > ") : "library"}</p>;
}

beforeEach(() => {
  fake = new FakeHistory();
  const history = window.history as unknown as Record<string, unknown>;
  Object.defineProperty(history, "state", { configurable: true, get: () => fake.state });
  history.pushState = fake.pushState;
  history.replaceState = fake.replaceState;
  history.go = fake.go;
});

afterEach(() => {
  const history = window.history as unknown as Record<string, unknown>;
  delete history.state;
  delete history.pushState;
  delete history.replaceState;
  delete history.go;
});

async function renderHarness(strict = false) {
  const screen = await render(strict ? <StrictMode><Harness /></StrictMode> : <Harness />);
  return screen.getByTestId("views");
}

test("adds an entry per opened view, and Back and Forward move through them", async () => {
  const shown = await renderHarness();

  setViews(["details"]);
  await expect.element(shown).toHaveTextContent("details");
  setViews(["details", "player"]);
  await expect.element(shown).toHaveTextContent("details > player");
  expect(fake.entries).toHaveLength(3);
  expect(fake.views()).toEqual(["details", "player"]);

  fake.back();
  await expect.poll(() => shown.element().textContent).toBe("details");
  fake.back();
  await expect.element(shown).toHaveTextContent("library");
  fake.forward();
  await expect.poll(() => shown.element().textContent).toBe("details");
  expect(fake.go).not.toHaveBeenCalled();
});

test("closing a view in the app moves the history back without a restore", async () => {
  const shown = await renderHarness();
  setViews(["details"]);
  await expect.element(shown).toHaveTextContent("details");

  setViews([]);
  await vi.waitFor(() => expect(fake.pending).toEqual([-1]));
  fake.land();

  await expect.element(shown).toHaveTextContent("library");
  expect(fake.index).toBe(0);
});

test("two closes before the history catches up do not reopen the first view", async () => {
  const shown = await renderHarness();
  setViews(["details"]);
  setViews(["details", "player"]);
  await expect.element(shown).toHaveTextContent("details > player");

  setViews(["details"]);
  await vi.waitFor(() => expect(fake.pending).toEqual([-1]));
  setViews([]);
  await expect.element(shown).toHaveTextContent("library");
  // One history.go() at a time: the second close waits for the first to land.
  expect(fake.pending).toEqual([-1]);

  fake.land();
  await vi.waitFor(() => expect(fake.pending).toEqual([-1]));
  await expect.element(shown).toHaveTextContent("library");

  fake.land();
  await expect.element(shown).toHaveTextContent("library");
  expect(fake.index).toBe(0);
  expect(fake.pending).toEqual([]);
});

test("a view opened while the history moves back gets its entry when it lands", async () => {
  const shown = await renderHarness();
  setViews(["details"]);
  await expect.element(shown).toHaveTextContent("details");

  setViews([]);
  await vi.waitFor(() => expect(fake.pending).toEqual([-1]));
  setViews(["other"]);
  await expect.element(shown).toHaveTextContent("other");

  fake.land();
  await vi.waitFor(() => expect(fake.views()).toEqual(["other"]));
  expect(fake.index).toBe(1);
  await expect.element(shown).toHaveTextContent("other");
});

test("the next episode replaces the player's entry", async () => {
  const shown = await renderHarness();
  setViews(["details", "episode 1"]);
  await expect.element(shown).toHaveTextContent("details > episode 1");

  setViews(["details", "episode 2"]);
  await expect.element(shown).toHaveTextContent("details > episode 2");

  expect(fake.entries).toHaveLength(3);
  expect(fake.views()).toEqual(["details", "episode 2"]);
});

test.each([
  ["", false],
  [" in strict mode", true],
])(
  "after a reload with views open, returns to the library entry%s",
  async (_, strict) => {
    fake.entries = [
      { catalogueViews: [] },
      { catalogueViews: ["details"] },
      { catalogueViews: ["details", "player"] },
    ];
    fake.index = 2;

    const shown = await renderHarness(strict);
    await expect.element(shown).toHaveTextContent("library");
    await vi.waitFor(() => expect(fake.pending).toEqual([-2]));

    fake.land();
    await expect.element(shown).toHaveTextContent("library");
    expect(fake.index).toBe(0);
    expect(fake.go).toHaveBeenCalledOnce();

    // Back from here leaves the app instead of reopening the dropped details.
    expect(fake.views()).toEqual([]);
  },
);
