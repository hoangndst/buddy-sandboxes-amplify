const PUBLIC_ASSET_PREFIX = "/assets/"

export function isPublicAssetPath(pathname: string) {
  if (!pathname.startsWith(PUBLIC_ASSET_PREFIX)) return false
  const rest = pathname.slice(PUBLIC_ASSET_PREFIX.length)
  return rest.length > 0 && !rest.split("/").includes("..")
}
