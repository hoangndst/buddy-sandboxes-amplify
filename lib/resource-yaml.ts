export function resourceYaml(
  kind: "Skill",
  name: string,
  spec: Record<string, unknown>
) {
  return JSON.stringify(
    {
      apiVersion: "buddy.io/v1alpha1",
      kind,
      metadata: { name },
      spec: Object.fromEntries(
        Object.entries(spec).filter(
          ([, value]) => value !== undefined && value !== null && value !== ""
        )
      ),
    },
    null,
    2
  )
}
