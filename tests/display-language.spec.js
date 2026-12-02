const { test, expect } = require("@playwright/test");

test("the site defaults to Simplified Chinese and remembers a switch to Traditional Chinese", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 844 });
  const toggle = page.locator("#displayLanguageToggle");
  await page.goto("/");
  await expect(toggle).toHaveText("繁體中文");
  await expect(page.locator("html")).toHaveAttribute("lang", "zh-CN");
  await expect(page.locator("#viewTitle")).toContainText("多益题海");
  await expect(page.locator("#mobileHome")).toHaveAccessibleName("打开菜单");
  await page.reload();
  await expect(toggle).toHaveText("繁體中文");
  await expect(page.locator("#viewTitle")).toContainText("多益题海");
  const question = await page.evaluate(() => {
    const question = getActiveBank().find(({ part, translation }) => part === "5" && translation);
    startSession([question], { count: 1, seconds: 0, shuffle: false, instant: true });
    return { prompt: question.prompt, translation: question.translation };
  });

  await expect(page.locator("#currentQuestionPrompt")).toHaveText(question.prompt);
  await page.locator('[data-choice="0"]').click();
  const translation = page.locator("#questionArea .feedback .translation-block").first();
  await expect(translation).toHaveText(
    "题目中文翻译：" + await page.evaluate(text => displayLanguage.simplify(text), question.translation)
  );
  await toggle.click();
  await expect(page.locator("html")).toHaveAttribute("lang", "zh-TW");
  await expect(translation).toHaveText("題目中文翻譯：" + question.translation);
  await expect(page.locator("#currentQuestionPrompt")).toHaveText(question.prompt);
  await page.reload();
  await expect(toggle).toHaveText("简体中文");
  await expect(page.locator("html")).toHaveAttribute("lang", "zh-TW");
});
