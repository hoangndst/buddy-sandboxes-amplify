import AxeBuilder from "@axe-core/playwright"
import { expect, test } from "@playwright/test"

test("login page is reachable and has no serious accessibility violations", async ({
  page,
}) => {
  await page.goto("/login")
  await expect(page.getByRole("heading", { name: "Sign in" })).toBeVisible()
  await expect(
    page.getByRole("button", { name: "Login with GitHub" })
  ).toBeVisible()
  await expect(
    page.getByRole("button", { name: "Sign in with token" })
  ).toBeVisible()
  const results = await new AxeBuilder({ page }).analyze()
  const serious = results.violations.filter(
    (item) => item.impact === "serious" || item.impact === "critical"
  )
  expect(serious).toEqual([])
})

test("theme switches between light and dark", async ({ page }) => {
  await page.goto("/login")
  await page.getByRole("button", { name: "Theme" }).click()
  await page.getByRole("menuitem", { name: "Light" }).click()
  await expect(page.locator("html")).toHaveClass(/light/)
  await page.getByRole("button", { name: "Theme" }).click()
  await page.getByRole("menuitem", { name: "Dark" }).click()
  await expect(page.locator("html")).toHaveClass(/dark/)
})

test("a rejected token shows an error", async ({ page }) => {
  await page.goto("/login")
  await page.getByLabel("API token").fill("not-a-real-token")
  await page.getByRole("button", { name: "Sign in with token" }).click()
  await expect(page.getByRole("alert")).toBeVisible()
})
