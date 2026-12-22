import { expect, test } from "@playwright/test"

test("public marketplace supports search and sign-in without horizontal overflow", async ({
  page,
}) => {
  await page.goto("/marketplace")
  await expect(
    page.getByRole("heading", { name: "Agent marketplace" })
  ).toBeVisible()
  await expect(
    page.getByRole("navigation", { name: "breadcrumb" })
  ).toHaveCount(1)
  await expect(page.getByText("Manage listings", { exact: true })).toHaveCount(
    0
  )

  const search = page.getByLabel("Search agent profiles")
  const query = "review & docs"
  await search.fill(query)
  await page.getByRole("button", { name: "Search", exact: true }).click()
  await expect(page).toHaveURL((url) => url.searchParams.get("q") === query)
  await expect(search).toHaveValue(query)
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth
    )
  ).toBe(true)
  const clear = page.getByRole("button", { name: "Clear", exact: true })
  await expect(clear).toHaveCount(1)
  await clear.click()
  await expect(page).toHaveURL("/marketplace")
  await expect(search).toHaveValue("")

  await page.getByRole("button", { name: "Sign in to publish" }).first().click()
  await expect(page).toHaveURL(
    (url) =>
      url.pathname === "/login" &&
      url.searchParams.get("next") === "/marketplace/manage"
  )
  await expect(page.getByRole("heading", { name: "Sign in" })).toBeVisible()
})

for (const path of [
  "/marketplace/manage",
  "/marketplace/manage/new",
  "/marketplace/manage/preview/example",
  "/marketplace/manage/compare/example",
]) {
  test(`signed-out visitors must sign in to access ${path}`, async ({
    page,
  }) => {
    await page.goto(path)
    await expect(page).toHaveURL(
      (url) =>
        url.pathname === "/login" && url.searchParams.get("next") === path
    )
    await expect(page.getByRole("heading", { name: "Sign in" })).toBeVisible()
  })
}
