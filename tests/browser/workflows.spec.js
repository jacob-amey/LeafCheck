import { test, expect } from "@playwright/test";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const demoDirectory = new URL("../../LeafCheck Regional Demo Photos/", import.meta.url);
const replay = JSON.parse(readFileSync(new URL("Current Model Results.json", demoDirectory), "utf8"));
const wrongCropPhoto = replay.photos.find((row) => row.filename.startsWith("08-"));
const photoPath = fileURLToPath(new URL(wrongCropPhoto.filename, demoDirectory));
const scoreText = (score) => `${(score * 100).toFixed(1)}%`;

async function ready(page) {
  await page.goto("/#home");
  await expect(page.locator("#model-status")).toHaveText("System operational");
}

test("photo scan, plant filtering, original scores, and saved history work together", async ({ page }) => {
  await ready(page);
  let uploads = 0;
  page.on("request", (request) => {
    if (request.method() === "POST" && request.url().includes("/api/predict/regional")) uploads++;
  });
  await page.locator("#photo").setInputFiles(photoPath);
  await expect(page.locator("#preview")).toBeVisible();
  await page.getByRole("button", { name: "Check photo", exact: true }).click();
  await expect(page.locator("#scope")).toHaveText("Automatic");
  await expect(page.locator("#predictions .prediction").first()).toContainText("Zucchini");
  await expect(page.locator("#top-score")).toHaveText(scoreText(wrongCropPhoto.automatic_score));
  await expect(page.locator(".confidence-panel")).toContainText("not a confirmed diagnosis");

  await page.locator("#plant").selectOption("tomato");
  await expect(page.locator("#results")).toBeHidden();
  await page.locator("#run").click();
  await expect(page.locator("#scope")).toHaveText("Filtered · Tomato");
  await expect(page.locator("#predictions .prediction").first()).toContainText("Yellow leaf curl virus");
  await expect(page.locator("#top-score")).toHaveText(scoreText(wrongCropPhoto.known_crop_score));
  await expect(page.locator("#scope-disagreement")).toBeVisible();
  expect(uploads).toBe(1);

  await page.getByRole("navigation", { name: "Main navigation" }).getByRole("link", { name: "History", exact: true }).click();
  await expect(page.locator("#history-list > li")).toHaveCount(2);
  await page.locator("#history-search").fill("no-matching-photo");
  await expect(page.locator("#history-list > li")).toHaveCount(0);
  await page.locator("#history-search").fill("yellow leaf curl");
  await expect(page.locator("#history-list > li")).toHaveCount(2);
  await page.locator("#history-mode").selectOption("guided");
  await expect(page.locator("#history-list > li")).toHaveCount(1);
  await page.locator("#history-list summary").click();
  await expect(page.locator("#history-list")).toContainText("Your selections · Tomato");
  await page.reload();
  await expect(page.locator("#history-list > li")).toHaveCount(2);
});

test("a failed guide request can be retried without reloading", async ({ page }) => {
  await ready(page);
  let requests = 0;
  await page.route("**/field-notes.json", async (route) => {
    requests++;
    if (requests === 1) await route.fulfill({ status: 503, body: "Unavailable" });
    else await route.continue();
  });
  await page.getByRole("link", { name: "Crop & Disease Guide", exact: true }).first().click();
  await page.locator("#guide-plant").selectOption("tomato");
  await page.locator("#guide-condition").selectOption("yellow_leaf_curl_virus");
  await expect(page.locator("#guide-disease")).toContainText("Condition notes are unavailable");
  await page.getByRole("button", { name: "Retry guide loading" }).click();
  await expect(page.locator("#guide-disease")).toContainText("whiteflies");
  await expect(page.locator("#guide-retry")).toBeHidden();
  expect(requests).toBe(2);
});

test("regional crop records recover after a failed request", async ({ page }) => {
  await ready(page);
  let requests = 0;
  await page.route("**/crop-guide.json", async (route) => {
    requests++;
    if (requests === 1) await route.fulfill({ status: 503, body: "Unavailable" });
    else await route.continue();
  });
  await page.getByRole("link", { name: "Crop & Disease Guide", exact: true }).first().click();
  await page.locator("#guide-browse > summary").click();
  await expect(page.locator("#guide-regional-count")).toContainText("unavailable");
  await page.locator("#guide-retry").click();
  await expect(page.locator("#guide-list > li")).toHaveCount(25);
  await page.locator("#guide-search").fill("apple");
  await expect(page.locator("#guide-list")).toContainText("Apple");
  await expect(page.locator("#guide-regional-count")).not.toContainText("unavailable");
  expect(requests).toBe(2);
});

test("returning to the guide retries a failed notes request", async ({ page }) => {
  await ready(page);
  let failed = false;
  await page.route("**/field-notes.json", async (route) => {
    if (!failed) { failed = true; await route.fulfill({ status: 503, body: "Unavailable" }); }
    else await route.continue();
  });
  const navigation = page.getByRole("navigation", { name: "Main navigation" });
  await navigation.getByRole("link", { name: "Crop & Disease Guide", exact: true }).click();
  await expect(page.locator("#guide-retry")).toBeVisible();
  await navigation.getByRole("link", { name: "Home", exact: true }).click();
  await navigation.getByRole("link", { name: "Crop & Disease Guide", exact: true }).click();
  await page.locator("#guide-plant").selectOption("corn");
  await page.locator("#guide-condition").selectOption("smut");
  await expect(page.locator("#guide-disease")).toContainText("galls");
  await expect(page.locator("#guide-retry")).toBeHidden();
});

test("invalid photo input displays a useful error and remains recoverable", async ({ page }) => {
  await ready(page);
  await page.locator("#photo").setInputFiles({ name: "empty.jpg", mimeType: "image/jpeg", buffer: Buffer.alloc(0) });
  await expect(page.locator("#run-error")).toHaveText("The selected file is empty.");
  await expect(page.locator("#run")).toBeDisabled();
  await page.locator("#photo").setInputFiles(photoPath);
  await expect(page.locator("#run-error")).toBeHidden();
  await expect(page.locator("#run")).toBeEnabled();
});

for (const width of [390, 768, 1440]) {
  test(`navigation and page widths work at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 1000 });
    await ready(page);
    const navigation = page.getByRole("navigation", { name: "Main navigation" });
    for (const [label, id] of [["History", "history"], ["Crop & Disease Guide", "crop-guide"], ["About", "info"], ["Home", "home"]]) {
      await navigation.getByRole("link", { name: label, exact: true }).click();
      await expect(page.locator(`#${id}`)).toBeVisible();
      await expect(page.locator("main > .page:visible")).toHaveCount(1);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
      await expect(navigation.getByRole("link", { name: label, exact: true })).toHaveAttribute("aria-current", "page");
    }
    await navigation.getByRole("link", { name: "About", exact: true }).click();
    const main = await page.locator(".about-main").boundingBox();
    const sidebar = await page.locator(".about-sidebar").boundingBox();
    if (width > 900) expect(sidebar.x).toBeGreaterThan(main.x + main.width);
    else expect(sidebar.y).toBeGreaterThan(main.y + main.height);
    await page.getByText("Model specifications", { exact: true }).click();
    await expect(page.locator("#model-specs")).toContainText("PyTorch");
    await expect(page.locator("#model-download")).toHaveText("Download primary checkpoint (.pt)");
  });
}

for (const raw of ['[incomplete', '{"unexpected":"object"}']) {
  test(`unreadable history can be backed up and cleared safely: ${raw}`, async ({ page }) => {
    await ready(page);
    await page.evaluate(raw => {
      localStorage.setItem('leafcheck.scan-history.v1', raw);
      localStorage.setItem('unrelated-preference', 'keep');
    }, raw);
    await page.getByRole('navigation').getByRole('link', {name:'History',exact:true}).click();
    await expect(page.locator('#history-message')).toContainText('could not be read');
    await expect(page.locator('#history-clear')).toBeVisible();
    const downloaded = page.waitForEvent('download');
    await page.getByRole('button', {name:'Download unreadable history backup'}).click();
    const backup = await downloaded;
    expect(backup.suggestedFilename()).toBe('leafcheck-history-unreadable.txt');
    expect(readFileSync(await backup.path(), 'utf8')).toBe(raw);
    await page.locator('#history-clear').click();
    await page.getByRole('button', {name:'Cancel',exact:true}).click();
    expect(await page.evaluate(()=>localStorage.getItem('leafcheck.scan-history.v1'))).toBe(raw);
    await page.locator('#history-clear').click();
    await page.getByRole('dialog').getByRole('button', {name:'Clear history',exact:true}).click();
    await expect(page.locator('#history-message')).toContainText('No saved scans yet');
    expect(await page.evaluate(()=>localStorage.getItem('leafcheck.scan-history.v1'))).toBeNull();
    expect(await page.evaluate(()=>localStorage.getItem('unrelated-preference'))).toBe('keep');
    await page.goto('/#home');
    await expect(page.locator('#model-status')).toHaveText('System operational');
    await page.locator('#photo').setInputFiles(photoPath);
    await page.locator('#run').click();
    await expect(page.locator('#results')).toBeVisible();
    await page.getByRole('navigation').getByRole('link', {name:'History',exact:true}).click();
    await expect(page.locator('#history-list > li')).toHaveCount(1);
  });
}

test('5000 saved scans paginate, search all records, export fully, and survive deletion', async ({ page }) => {
  await ready(page);
  await page.evaluate(()=>{
    const rows=Array.from({length:5000},(_,index)=>({id:String(index),time:new Date(1700000000000+1000*index).toISOString(),filename:`leaf-${index}.jpg`,mode:'automatic',knownCrop:null,knownCondition:null,modelVersion:'leafcheck125-regional-v1',matches:[{label:'apple__black_rot',score:.6},{label:'apple__rust',score:.3},{label:'apple__healthy',score:.1}],automaticMatch:'apple__black_rot'}));
    localStorage.setItem('leafcheck.scan-history.v1',JSON.stringify(rows));
  });
  await page.getByRole('navigation').getByRole('link', {name:'History',exact:true}).click();
  await expect(page.locator('#history-list > li')).toHaveCount(50);
  await expect(page.locator('#history-page')).toContainText('Page 1 of 100');
  await expect(page.locator('#history-previous')).toBeDisabled();
  await page.locator('#history-next').click();
  await expect(page.locator('#history-page')).toContainText('Page 2 of 100');
  await expect(page.locator('#history-list summary').first()).toBeFocused();
  await expect(page.locator('#history-list summary').first()).toContainText('leaf-4949.jpg');
  await page.locator('#history-search').fill('leaf');
  await expect(page.locator('#history-page')).toContainText('Page 1 of 100');
  await expect(page.locator('#history-list > li')).toHaveCount(50);
  await page.locator('#history-search').fill('leaf-1000.jpg');
  await expect(page.locator('#history-list > li')).toHaveCount(1);
  await expect(page.locator('#history-list')).toContainText('leaf-1000.jpg');
  const downloaded=page.waitForEvent('download');
  await page.locator('#history-export').click();
  expect(JSON.parse(readFileSync(await (await downloaded).path(),'utf8'))).toHaveLength(5000);
  await page.locator('#history-list summary').click();
  await page.getByRole('button',{name:'Delete scan of leaf-1000.jpg',exact:true}).click();
  await expect(page.locator('#history-message')).toHaveText('No scans match these filters.');
  await page.locator('#history-search').fill('');
  await expect(page.locator('#history-message')).toContainText('4999 saved scans');
  await expect(page.locator('#history-list > li')).toHaveCount(50);
});
