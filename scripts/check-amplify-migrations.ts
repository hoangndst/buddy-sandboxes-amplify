import { execFileSync } from "node:child_process"
import { readdir, readFile } from "node:fs/promises"
import { resolve } from "node:path"

const migrationDirectory = resolve("migrations")
const entries = await readdir(migrationDirectory, { withFileTypes: true })
const unexpected = entries.filter(
  (entry) => !entry.isFile() || !/^\d{14}_[a-z0-9_]+\.sql$/.test(entry.name)
)
if (unexpected.length) {
  throw new Error(
    `Amplify migration directory has unsupported entries: ${unexpected.map((entry) => entry.name).join(", ")}`
  )
}

const files = entries.map((entry) => entry.name).sort()
if (!files.length) throw new Error("No migrations found")
if (new Set(files.map((name) => name.slice(0, 14))).size !== files.length) {
  throw new Error("Amplify migration filenames must be unique")
}

const requestedBase = process.env.MIGRATION_BASE || "HEAD"
if (!/^(HEAD|[0-9a-f]{40})$/.test(requestedBase))
  throw new Error("Expected a base commit")
const git = (...args: string[]) =>
  execFileSync("git", args, { encoding: "utf8" })
const gitTree = (revision: string) => {
  try {
    return execFileSync(
      "git",
      ["rev-parse", "--verify", `${revision}^{tree}`],
      {
        encoding: "utf8",
        stdio: ["ignore", "pipe", "pipe"],
      }
    ).trim()
  } catch {
    return ""
  }
}

let base = requestedBase
if (!gitTree(base)) {
  const fallback = gitTree("HEAD^") ? "HEAD^" : gitTree("HEAD") ? "HEAD" : ""
  if (!fallback) throw new Error("Expected a base commit")
  console.log(
    `Migration base ${requestedBase} is unavailable; comparing against ${fallback}.`
  )
  base = fallback
}

const applied = git("ls-tree", "--name-only", base, "--", "migrations").trim()
  ? git("ls-tree", "--name-only", base + ":migrations")
      .trim()
      .split("\n")
      .filter((file) => file.endsWith(".sql"))
      .sort()
  : []
for (const file of applied) {
  if (
    !files.includes(file) ||
    git("show", base + ":migrations/" + file) !==
      (await readFile(resolve(migrationDirectory, file), "utf8"))
  )
    throw new Error("Applied migration changed: " + file)
}
for (const file of files) {
  const sql = (await readFile(resolve(migrationDirectory, file), "utf8")).trim()
  if (!applied.includes(file)) {
    if (file.slice(0, 14) <= (applied.at(-1)?.slice(0, 14) ?? ""))
      throw new Error(
        "Migration must follow the last applied timestamp: " + file
      )
    const statements = sql.replace(/--[^\n]*|\/\*[\s\S]*?\*\//g, " ")
    if (
      /\b(?:drop\s+(?:table|schema|column|type|database)|truncate|disable\s+row\s+level\s+security)\b/i.test(
        statements
      )
    )
      throw new Error("Destructive schema change requires review: " + file)
  }
  if (
    !sql ||
    !/\b(create|alter|drop|grant|revoke|comment|select|do)\b/i.test(sql)
  ) {
    throw new Error(`${file} is empty or does not contain SQL statements`)
  }
  if (/^\s*(begin|commit|rollback)\s*;/im.test(sql)) {
    throw new Error(
      `${file} must not control transactions; Amplify wraps each migration`
    )
  }
}

console.log(`Amplify migration files are valid (${files.length}).`)
