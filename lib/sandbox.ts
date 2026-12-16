export type SuspendInput = {
  workspaceRef?: string | null
  workspace?: {
    ephemeral?: boolean
    persistentVolumeClaim?: { claimName?: string; readOnly?: boolean } | null
  } | null
  effectiveWorkspace?: { readOnly?: boolean } | null
}

export function canSuspendSandbox(sandbox: SuspendInput) {
  const readOnly =
    sandbox.effectiveWorkspace?.readOnly ??
    Boolean(sandbox.workspace?.persistentVolumeClaim?.readOnly)
  if (sandbox.workspaceRef) return !readOnly
  if (sandbox.workspace?.persistentVolumeClaim?.claimName) return !readOnly
  return Boolean(
    sandbox.workspace && sandbox.workspace.ephemeral === false && !readOnly
  )
}
