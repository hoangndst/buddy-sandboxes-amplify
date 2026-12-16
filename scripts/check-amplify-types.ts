import { execFileSync } from "node:child_process"
import { mkdtemp, readFile, rm } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join, resolve } from "node:path"

const temporaryDirectory = await mkdtemp(join(tmpdir(), "amplify-types-"))
const generatedPath = join(temporaryDirectory, "database.types.ts")

try {
  execFileSync(
    "aws",
    [
      "amplifygen3",
      "local",
      "gen-types",
      "--schema",
      "public",
      "--output-file",
      generatedPath,
    ],
    { stdio: "inherit" }
  )
  const [generated, committed] = await Promise.all([
    readFile(generatedPath, "utf8"),
    readFile(resolve("lib/amplify/database.types.ts"), "utf8"),
  ])
  if (generated !== committed) {
    throw new Error("Amplify Data API types are stale. Run bun run db:types.")
  }
  console.log("Amplify Data API types are current.")
} finally {
  await rm(temporaryDirectory, { recursive: true, force: true })
}
