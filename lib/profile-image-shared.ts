export const maxProfileImageBytes = 300 * 1024
export const maxProfileImageInputBytes = 5 * 1024 * 1024

export type ProfileImageTarget =
  { type: "user" } | { type: "agent"; agentId: string }
