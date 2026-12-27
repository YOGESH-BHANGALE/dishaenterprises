import { afterEach, describe, expect, it, vi } from "vitest";
import { act, waitFor } from "@testing-library/react";
import { hydrateRoot, type Root } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { FadeIn } from "@/components/ui/motion";

const changeListeners = new Set<() => void>();
const reducedMotionQuery = {
  matches: false,
  addEventListener: (_type: string, listener: () => void) => {
    changeListeners.add(listener);
  },
  removeEventListener: () => {},
};

function setReducedMotion(matches: boolean) {
  reducedMotionQuery.matches = matches;
  changeListeners.forEach((listener) => listener());
}

class ImmediateIntersectionObserver {
  constructor(private readonly callback: IntersectionObserverCallback) {}
  observe(target: Element) {
    this.callback(
      [{ isIntersecting: true, target } as IntersectionObserverEntry],
      this as unknown as IntersectionObserver
    );
  }
  unobserve() {}
  disconnect() {}
  takeRecords() {
    return [];
  }
}

describe("FadeIn with reduced motion enabled on the visitor's device", () => {
  let root: Root | undefined;

  afterEach(() => {
    act(() => root?.unmount());
    root = undefined;
    document.body.innerHTML = "";
    vi.unstubAllGlobals();
  });

  it("does not leave server-rendered content stuck at zero opacity", async () => {
    vi.stubGlobal("matchMedia", () => reducedMotionQuery);
    vi.stubGlobal("IntersectionObserver", ImmediateIntersectionObserver);

    const section = (
      <FadeIn>
        <h1>Reliable Irrigation Components</h1>
      </FadeIn>
    );

    // The server renders without knowing the visitor's preference.
    const html = renderToString(section);
    expect(html).toContain("opacity:0");

    // The browser then hydrates that HTML with the preference switched on.
    setReducedMotion(true);
    const container = document.createElement("div");
    document.body.appendChild(container);
    container.innerHTML = html;

    await act(async () => {
      root = hydrateRoot(container, section);
    });

    const wrapper = container.firstElementChild as HTMLElement;
    await waitFor(() => expect(wrapper.style.opacity).toBe("1"), {
      timeout: 3000,
    });
  });
});
