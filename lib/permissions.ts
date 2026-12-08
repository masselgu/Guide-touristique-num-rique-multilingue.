import type { Role } from "./storage"
import { readStored } from "./storage"

export const PERMISSION_RESOURCES = [
  "places",
  "cities",
  "categories",
  "contributions",
  "users",
  "events",
  "media",
  "translations",
  "reports",
  "audit",
  "settings",
] as const

export const PERMISSION_ACTIONS = [
  "read",
  "create",
  "update",
  "delete",
  "publish",
  "approve",
  "export",
] as const

export type PermissionResource = (typeof PERMISSION_RESOURCES)[number]
export type PermissionAction = (typeof PERMISSION_ACTIONS)[number]
export type PermissionsMatrix = Record<Role, Record<PermissionResource, Record<PermissionAction, boolean>>>

function makeRow(allowed: PermissionAction[]): Record<PermissionAction, boolean> {
  return {
    read: allowed.includes("read"),
    create: allowed.includes("create"),
    update: allowed.includes("update"),
    delete: allowed.includes("delete"),
    publish: allowed.includes("publish"),
    approve: allowed.includes("approve"),
    export: allowed.includes("export"),
  }
}

export function defaultPermissionsMatrix(): PermissionsMatrix {
  const all = [...PERMISSION_ACTIONS]
  const admin = Object.fromEntries(PERMISSION_RESOURCES.map((r) => [r, makeRow(all)])) as Record<
    PermissionResource,
    Record<PermissionAction, boolean>
  >
  const contributor = Object.fromEntries(
    PERMISSION_RESOURCES.map((r) => {
      if (r === "places" || r === "contributions" || r === "media") return [r, makeRow(["read", "create"])]
      if (r === "cities" || r === "categories" || r === "events") return [r, makeRow(["read"])]
      return [r, makeRow([])]
    }),
  ) as Record<PermissionResource, Record<PermissionAction, boolean>>
  const visitor = Object.fromEntries(
    PERMISSION_RESOURCES.map((r) => {
      if (r === "places" || r === "cities" || r === "categories" || r === "events") return [r, makeRow(["read"])]
      return [r, makeRow([])]
    }),
  ) as Record<PermissionResource, Record<PermissionAction, boolean>>

  return { visitor, contributor, administrator: admin }
}

export function normalizePermissionsMatrix(raw?: Partial<PermissionsMatrix> | null): PermissionsMatrix {
  const defaults = defaultPermissionsMatrix()
  if (!raw) return defaults
  const roles: Role[] = ["visitor", "contributor", "administrator"]
  const out = {} as PermissionsMatrix
  for (const role of roles) {
    out[role] = {} as Record<PermissionResource, Record<PermissionAction, boolean>>
    for (const resource of PERMISSION_RESOURCES) {
      out[role][resource] = {} as Record<PermissionAction, boolean>
      for (const action of PERMISSION_ACTIONS) {
        out[role][resource][action] =
          role === "administrator"
            ? true
            : Boolean(raw[role]?.[resource]?.[action] ?? defaults[role][resource][action])
      }
    }
  }
  return out
}

export function hasPermission(
  role: Role,
  resource: PermissionResource,
  action: PermissionAction,
  matrix?: PermissionsMatrix | null,
): boolean {
  if (role === "administrator") return true
  const resolved = matrix
    ? normalizePermissionsMatrix(matrix)
    : normalizePermissionsMatrix(readStored<{ permissions?: PermissionsMatrix } | null>("maroc-admin-v1", null)?.permissions)
  return Boolean(resolved[role]?.[resource]?.[action])
}
