import { preview } from "vite";
const server = await preview({
  preview: { host: "127.0.0.1", port: 5185, strictPort: true },
});
import chromium from "@sparticuz/chromium";
import { chromium as pw } from "@playwright/test";
import assert from "node:assert/strict";
const b = await pw.launch({
  executablePath: await chromium.executablePath(),
  args: chromium.args.filter((a) => !a.includes("disable-web-security")),
});
try {
  const p = await b.newPage();
  p.setDefaultTimeout(20000);
  p.on("pageerror", (e) => console.error(e));
  p.on("dialog", (d) => d.accept());
  const click = (name) =>
    p.getByRole("button", { name, exact: true }).first().click();
  await p.goto("http://127.0.0.1:5185");
  await p.getByText("Your life is more than its headlines.").waitFor();
  for (const width of [390, 768, 1280, 1600]) {
    await p.setViewportSize({ width, height: 850 });
    assert(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
  }
  await click("Read the evidence behind a finding");
  await p.locator("dialog .refline").waitFor();
  await click("Close");
  await click("Trust centre");
  if (await p.getByText("Save your review securely",{exact:true}).count()) {await p.getByLabel("Email",{exact:true}).waitFor();await p.getByLabel("Password",{exact:true}).waitFor();}
  else {await p.getByText(/Cloud backup needs the running source app/).waitFor();}
  await click("My year");
  await click("Quick tour");
  await click("Next");
  await click("Explore findings");
  await click("My year");
  await click("Explore sample years");
  await click("Explore student");
  await p.getByText("Practice beyond the milestones").waitFor();
  await click("Guide & FAQ");
  await p.getByLabel("Search questions").fill("privacy");
  await p.locator(".faq summary").first().click();
  await click("Check privacy");
  await click("Keep this year local");
  await p.getByText("0 records eligible for Gemini", { exact: true }).waitFor();
  await click("Guide & FAQ");
  await click("Explore studio team");
  await p.getByText("Inside the busiest revision month").waitFor();
  await click("Explore insights");
  await p
    .getByText(/sources · Review/)
    .first()
    .click();
  await p.getByLabel("Correction").fill("We hired two people.");
  await click("Save correction");
  await p.getByText("We hired two people.").first().waitFor();
  await p.getByText("Plan this").first().click();
  await p.getByLabel("Action", { exact: true }).waitFor();
  await click("Add memories");
  await p.locator("input[type=file]").setInputFiles({
    name: "demo.csv",
    mimeType: "text/csv",
    buffer: Buffer.from(
      "Date,Item\n2026-01-02,PrivateGem\n2026-01-03,PublicGem",
    ),
  });
  await p.getByText(/2 added/).waitFor();
  await click("My story");
  await p
    .getByText(/PublicGem/)
    .first()
    .click();
  assert(
    !(await p.getByLabel("Story preview").inputValue()).includes("PrivateGem"),
  );
  const previewBox = p.getByLabel("Story preview");
  const before = await previewBox.inputValue();
  await previewBox.fill("");
  assert(
    await p.getByRole("button", { name: "Download story (.txt)" }).isDisabled(),
  );
  await previewBox.fill(before);
  await click("Write story with Gemini");
  assert(!(await p.locator("pre").innerText()).includes("PrivateGem"));
  await click("Send to Gemini");
  await p.getByText(/Gemini is offline/).waitFor();
  await click("Close");
  const dl = p.waitForEvent("download");
  await click("Download story (.txt)");
  assert.equal((await dl).suggestedFilename(), "Footnotes-2026.txt");
  await p.goto(new URL("./Footnotes.html", import.meta.url).href);
  await p.getByText("Your life is more than its headlines.").waitFor();
  await p.setViewportSize({ width: 390, height: 844 });
  await click("Guide & FAQ");
  await click("Explore student");
  await click("Evidence pending");
  await p
    .getByText("What became easier after those practice sessions?")
    .waitFor();
  await click("Close");
  await click("Trust centre");
  await p.getByText(/Cloud backup needs the running source app/).waitFor();
  assert(
    await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
  );
  console.log("PASS");
} finally {
  await b.close();
  await server.close();
}
