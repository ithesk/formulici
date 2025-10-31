import type { RolUsuario } from "@/types/database";

// Jerarquía de roles (de mayor a menor privilegio)
const ROLE_HIERARCHY: Record<RolUsuario, number> = {
  Dueño: 4,
  Admin: 3,
  Analista: 2,
  Usuario: 1,
};

/**
 * Verifica si un rol tiene permisos suficientes (mayor o igual al rol requerido)
 */
export function hasPermission(userRole: RolUsuario, requiredRole: RolUsuario): boolean {
  return ROLE_HIERARCHY[userRole] >= ROLE_HIERARCHY[requiredRole];
}

/**
 * Verifica si el usuario es Dueño o Admin
 */
export function isAdminOrOwner(role: RolUsuario): boolean {
  return role === "Dueño" || role === "Admin";
}

/**
 * Verifica si el usuario puede gestionar otros usuarios
 */
export function canManageUsers(role: RolUsuario): boolean {
  return isAdminOrOwner(role);
}

/**
 * Verifica si el usuario puede gestionar la empresa
 */
export function canManageCompany(role: RolUsuario): boolean {
  return isAdminOrOwner(role);
}

/**
 * Verifica si el usuario puede invitar a otros usuarios
 */
export function canInviteUsers(role: RolUsuario): boolean {
  return isAdminOrOwner(role);
}

/**
 * Obtiene los roles que un usuario puede asignar
 * (Solo puede asignar roles de nivel inferior o igual)
 */
export function getAssignableRoles(userRole: RolUsuario): RolUsuario[] {
  const userLevel = ROLE_HIERARCHY[userRole];
  return (Object.keys(ROLE_HIERARCHY) as RolUsuario[]).filter(
    (role) => ROLE_HIERARCHY[role] <= userLevel
  );
}

/**
 * Obtiene una descripción del rol
 */
export function getRoleDescription(role: RolUsuario): string {
  const descriptions: Record<RolUsuario, string> = {
    Dueño: "Acceso completo y gestión total de la empresa",
    Admin: "Puede gestionar usuarios y configuración de la empresa",
    Analista: "Puede analizar datos y generar reportes",
    Usuario: "Acceso básico para visualizar información",
  };
  return descriptions[role];
}

/**
 * Obtiene el color asociado al rol (para UI)
 */
export function getRoleColor(role: RolUsuario): string {
  const colors: Record<RolUsuario, string> = {
    Dueño: "purple",
    Admin: "blue",
    Analista: "green",
    Usuario: "gray",
  };
  return colors[role];
}
