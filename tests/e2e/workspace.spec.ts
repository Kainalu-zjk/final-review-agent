import { expect, test } from "playwright/test";

test("course workspace previews documents and switches learning modes", async ({ page }) => {
  await page.route("**/api/questions/wrongs?**", async (route) => {
    await route.fulfill({
      contentType: "application/json",
      json: { wrongAnswers: [] },
    });
  });

  await page.goto("/");

  await expect(page.getByRole("heading", { name: "期末复习工作台" })).toBeVisible();
  await expect(page.getByLabel("PDF或PPT预览")).toBeVisible();
  await expect(page.getByText("National Income Accounting").first()).toBeVisible();

  await page.getByRole("button", { name: "课程目录" }).click();
  await expect(page.getByLabel("课程资料目录")).toBeVisible();
  await expect(page.getByLabel("课程资料列表")).toBeVisible();
  const directoryCanScroll = await page
    .getByLabel("课程资料列表")
    .evaluate((element) => element.scrollHeight > element.clientHeight);
  expect(directoryCanScroll).toBe(true);
  await page.getByRole("button", { name: /Aggregate Supply and Demand/ }).click();
  await expect(page.getByLabel("当前预览资料")).toContainText(
    "4-IPPTChap005-Aggregate Supply and Demand-5.5.pdf",
  );
  await expect(page.getByLabel("课程资料目录")).toBeHidden();

  await page
    .getByLabel("选择课程资料文件")
    .setInputFiles("tests/fixtures/macro-review.md");
  await expect(page.getByLabel("当前预览资料")).toContainText("macro-review.md");
  await expect(page.getByLabel("当前预览资料")).toContainText("本地上传");

  await expect(page.getByRole("tab", { name: "AI问答助手" })).toHaveAttribute(
    "aria-selected",
    "true",
  );

  await page.getByRole("tab", { name: "AI题库" }).click();
  await expect(page.getByRole("tabpanel", { name: "AI题库" })).toBeVisible();
  await expect(page.getByRole("button", { name: "生成选择题" })).toBeVisible();

  await page.getByRole("tab", { name: "错题本" }).click();
  await expect(page.getByRole("tabpanel", { name: "错题本" })).toBeVisible();
  await expect(page.getByText("暂无错题").first()).toBeVisible();
});
