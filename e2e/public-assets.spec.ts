import { expect, test } from "@playwright/test"

test("branding assets load without a session", async ({ request }) => {
  const logo = await request.get("/assets/buddy.svg", { maxRedirects: 0 })
  expect(logo.status()).toBe(200)
  expect(logo.headers()["content-type"]).toContain("image/svg+xml")
  expect(logo.headers().location).toBeUndefined()

  const favicon = await request.get("/assets/buddy-favicon-32.png", {
    maxRedirects: 0,
  })
  expect(favicon.status()).toBe(200)
  expect(favicon.headers()["content-type"]).toContain("image/png")
  expect(favicon.headers().location).toBeUndefined()
})

test("a root image and a console page stay behind the session", async ({
  request,
}) => {
  const rootImage = await request.get("/buddy.svg", { maxRedirects: 0 })
  expect(rootImage.status()).toBe(307)
  expect(rootImage.headers().location).toContain("/login")

  const sandboxes = await request.get("/sandboxes", { maxRedirects: 0 })
  expect(sandboxes.status()).toBe(307)
  expect(sandboxes.headers().location).toContain("/login?next=%2Fsandboxes")

  const skills = await request.get("/skills", { maxRedirects: 0 })
  expect(skills.status()).toBe(307)
  expect(skills.headers().location).toContain("/login?next=%2Fskills")

  const callback = await request.get("/auth/github/callback", {
    maxRedirects: 0,
  })
  expect(callback.status()).toBe(307)
  expect(callback.headers().location).toContain(
    "githubError=authorization_failed"
  )
  expect(callback.headers().location ?? "").not.toContain("next=")
})
