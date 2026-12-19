import chromium from "@sparticuz/chromium";
import { chromium as pw } from "@playwright/test";
import assert from "node:assert/strict";
const b = await pw.launch({
  executablePath: await chromium.executablePath(),
  args: chromium.args.filter((a) => !a.includes("disable-web-security")),
});
try {
  const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
  p.setDefaultTimeout(15000);
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("dialog", (d) => d.accept());
  await p.goto("http://127.0.0.1:4173/?static", {
    waitUntil: "domcontentloaded",
  });
  await p
    .getByRole("heading", { name: "Your life is more than its headlines." })
    .waitFor();
  await p.screenshot({ path: "/tmp/footnotes-desktop.png" });
  await p.setViewportSize({ width: 390, height: 844 });
  await p.screenshot({ path: "/tmp/footnotes-mobile.png" });
  assert(
    await p.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth + 1,
    ),
    "landing horizontal overflow",
  );
  await p.evaluate(() => localStorage.setItem("footnotes.onboarded.v1", "1"));
  await p.goto("http://127.0.0.1:4173/?static#/app/sources", {
    waitUntil: "domcontentloaded",
  });
  const modal = p.getByRole("dialog");
  if (await modal.count()) {
    let close = modal.getByRole("button", { name: /close|skip/i });
    if (await close.count()) await close.first().click();
  }
  await p.getByRole("heading", { name: "Your sources" }).waitFor();
  await p
    .locator("input[type=file]")
    .setInputFiles({
      name: "test-2026.txt",
      mimeType: "text/plain",
      buffer: Buffer.from("2026-01-05 A test note"),
    });
  await p.getByText("test-2026.txt", { exact: true }).waitFor();
  assert(
    await p
      .getByRole("button", {
        name: /Analyse with current permissions|Analyse sources/,
      })
      .isEnabled(),
  );
  await p
    .getByRole("button", {
      name: /Analyse with current permissions|Analyse sources/,
    })
    .click();
  await p.getByText(/Add GEMINI_API_KEY to .env.local/).waitFor();
  await p.getByRole("link", { name: "My Year", exact: true }).click();
  await p.getByText("Your year hasn’t been read yet.").waitFor(); // genuine empty state, no fake output
  await p.getByRole("link", { name: "Trust", exact: true }).click();
  await p.getByRole("heading", { name: "Optional cloud backup" }).waitFor();
  await p.getByRole("button", { name: "Sign in", exact: true }).waitFor();
  await p
    .getByRole("button", { name: "Delete current review", exact: true })
    .click();
  await p.getByLabel("Type DELETE").fill("DELETE");
  await p.getByRole("button", { name: "Delete permanently" }).click();
  await p.getByText("Your current session data has been deleted.").waitFor();
  await p.getByRole("link", { name: "Sources", exact: true }).click();
  await p.getByText(/No sources yet/).waitFor();
  assert(
    await p.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth + 1,
    ),
    "sources horizontal overflow",
  );
  assert.deepEqual(errors, []);
  console.log(
    "PASS: desktop/mobile landing, real upload, honest missing-key state, guest navigation, cloud controls, deletion, no page errors.",
  );
} finally {
  await b.close();
}
