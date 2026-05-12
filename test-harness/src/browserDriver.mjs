// Playwright wrapper for the test harness.
//
// Three responsibilities:
//   1. snapshot() — produce a small structured digest of the current screen for Claude
//   2. executeAction(action) — dispatch a Claude-decided action (click/fill/etc.) via Playwright
//   3. signIn() — drive the persona through the auth flow once at scenario start
//
// Selector convention: snapshot() emits two kinds of selectors per interactable —
//   - data-testid if present  → "[data-testid=create-fund]"
//   - else role+name          → "role:button:name:Create fund"
// executeAction() dispatches accordingly. Keeping selectors stable across runs is
// the responsibility of the React app, not this driver.

import { chromium } from "@playwright/test";

export class BrowserDriver {
  constructor({ targetUrl, headed = false }) {
    this.targetUrl = targetUrl;
    this.headed = headed;
    this.browser = null;
    this.context = null;
    this.page = null;
  }

  async start() {
    this.browser = await chromium.launch({ headless: !this.headed });
    this.context = await this.browser.newContext({
      viewport: { width: 390, height: 844 }, // iPhone 14 — Orinoco is mobile-first PWA
      locale: "en-LU",
      timezoneId: "Europe/Luxembourg",
    });
    this.page = await this.context.newPage();
    await this.page.goto(this.targetUrl, { waitUntil: "domcontentloaded" });
  }

  async signIn(email, password) {
    // The auth flow may already be loaded; navigate to root then look for sign-in inputs.
    await this.page.waitForLoadState("networkidle", { timeout: 5000 }).catch(() => {});
    const emailField = this.page.getByLabel("Email", { exact: false }).first();
    const passwordField = this.page.getByLabel("Password", { exact: false }).first();
    if (!(await emailField.count())) {
      // Already signed in (or no auth surface present in this state).
      return { ok: true, alreadySignedIn: true };
    }
    await emailField.fill(email);
    await passwordField.fill(password);
    await this.page.getByRole("button", { name: /sign in/i }).click();
    await this.page.waitForLoadState("networkidle", { timeout: 10000 }).catch(() => {});
    return { ok: true, alreadySignedIn: false };
  }

  // Returns: { url, screen, visibleTextSummary, interactables, screenshotPng (optional base64) }
  async snapshot({ withScreenshot = false } = {}) {
    const url = this.page.url();
    const dom = await this.page.evaluate(() => {
      // Collect a compact digest of what the user can see.
      const visibleText = (() => {
        const seen = new Set();
        const walk = (node, out) => {
          if (out.length > 1500) return; // hard cap
          if (node.nodeType === 3) {
            const t = (node.textContent || "").trim();
            if (t && !seen.has(t)) {
              seen.add(t);
              out.push(t);
            }
          } else if (node.nodeType === 1) {
            const style = window.getComputedStyle(node);
            if (style.display === "none" || style.visibility === "hidden") return;
            for (const child of node.childNodes) walk(child, out);
          }
        };
        const out = [];
        walk(document.body, out);
        return out.slice(0, 80).join(" • ");
      })();

      const interactables = [];
      const seenSel = new Set();
      const push = (el, role) => {
        const testid = el.getAttribute("data-testid");
        const name =
          el.getAttribute("aria-label") ||
          el.textContent?.trim().slice(0, 60) ||
          el.getAttribute("placeholder") ||
          el.getAttribute("name") ||
          "";
        const selector = testid
          ? `[data-testid=${testid}]`
          : name
            ? `role:${role}:name:${name}`
            : null;
        if (!selector || seenSel.has(selector)) return;
        seenSel.add(selector);
        interactables.push({ role, tag: el.tagName.toLowerCase(), name, selector });
      };

      document.querySelectorAll("button:not([disabled])").forEach((el) => push(el, "button"));
      document.querySelectorAll("a[href]").forEach((el) => push(el, "link"));
      document.querySelectorAll("input:not([type=hidden]), textarea, select").forEach((el) =>
        push(el, "textbox"),
      );
      document.querySelectorAll("[role=tab], [role=menuitem]").forEach((el) =>
        push(el, el.getAttribute("role")),
      );

      // Best-effort screen identifier — use the deepest visible h1/h2 or the URL path.
      const heading =
        document.querySelector("h1")?.textContent?.trim() ||
        document.querySelector("h2")?.textContent?.trim() ||
        "";

      return { visibleText, interactables: interactables.slice(0, 40), heading };
    });

    const result = {
      url,
      screen: dom.heading || new URL(url).pathname,
      visibleTextSummary: dom.visibleText,
      interactables: dom.interactables,
    };

    if (withScreenshot) {
      const buf = await this.page.screenshot({ fullPage: false });
      result.screenshotPng = buf.toString("base64");
    }
    return result;
  }

  // Dispatches a Claude-decided action. Returns { ok, error?, dwellMs }.
  async executeAction(action) {
    const start = Date.now();
    try {
      switch (action.action) {
        case "click":
          await this.locate(action.target).click({ timeout: 5000 });
          break;
        case "fill":
          await this.locate(action.target).fill(action.value ?? "", { timeout: 5000 });
          break;
        case "select":
          await this.locate(action.target).selectOption(action.value, { timeout: 5000 });
          break;
        case "navigate":
          // Treat target as either a URL path or a known nav-item slug.
          if (action.target.startsWith("/") || action.target.startsWith("http")) {
            await this.page.goto(action.target.startsWith("http") ? action.target : `${this.targetUrl}${action.target}`);
          } else {
            await this.page.getByRole("link", { name: new RegExp(action.target, "i") }).click({ timeout: 5000 });
          }
          break;
        case "scroll":
          await this.page.mouse.wheel(0, 400);
          break;
        case "back":
          await this.page.goBack({ waitUntil: "domcontentloaded" });
          break;
        case "wait":
          await this.page.waitForTimeout(800);
          break;
        case "invoke_coach":
          // Best-effort: look for the floating Coach bubble or a "Coach" nav item.
          await this.page
            .getByRole("button", { name: /coach/i })
            .first()
            .click({ timeout: 5000 });
          break;
        case "done":
        case "quit":
          // No-op at the driver level — the runner handles loop exit.
          break;
        default:
          return { ok: false, error: `Unknown action: ${action.action}`, dwellMs: Date.now() - start };
      }
      // Settle the page after any state-changing action.
      await this.page.waitForLoadState("networkidle", { timeout: 3000 }).catch(() => {});
      return { ok: true, dwellMs: Date.now() - start };
    } catch (err) {
      return { ok: false, error: err.message, dwellMs: Date.now() - start };
    }
  }

  // Resolve a snapshot-emitted selector into a Playwright Locator.
  locate(selector) {
    if (!selector) {
      throw new Error("Action target is empty — nothing to locate");
    }
    if (selector.startsWith("[")) {
      return this.page.locator(selector);
    }
    if (selector.startsWith("role:")) {
      // role:button:name:Create fund
      const parts = selector.split(":");
      const role = parts[1];
      const name = parts.slice(3).join(":");
      return this.page.getByRole(role, { name, exact: false }).first();
    }
    // Fallback: treat as a CSS selector or accessible name.
    return this.page.locator(selector).first();
  }

  async close() {
    if (this.browser) {
      await this.browser.close();
      this.browser = null;
    }
  }
}
