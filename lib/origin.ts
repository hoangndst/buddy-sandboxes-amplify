export function buddyOrigin(env: NodeJS.ProcessEnv = process.env) {
  const origin = env.BUDDY_API_URL?.trim().replace(/\/$/, "")
  if (!origin) throw new Error("BUDDY_API_URL is required")
  return origin
}
