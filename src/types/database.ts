// Enums
export type TipoEmpresa = "SRL" | "EIRL" | "S.A." | "Persona Física";
export type RolUsuario = "Dueño" | "Admin" | "Analista" | "Usuario";
export type TenderEstado =
  | "borrador"
  | "en_preparacion"
  | "presentada"
  | "subsanacion"
  | "adjudicada"
  | "perdida"
  | "cancelada";
export type TenderEvento =
  | "created"
  | "updated"
  | "state_changed"
  | "item_added"
  | "item_updated"
  | "item_removed"
  | "doc_generated";

// Tipos de base de datos
export interface Empresa {
  id: string;
  nombre_empresa: string;
  rnc: string;
  tipo_empresa: TipoEmpresa;
  representante_legal: string;
  cedula_representante: string;
  direccion_empresa: string;
  correo_empresa: string;
  telefono_empresa: string;
  pagina_web?: string;
  created_at: string;
  updated_at: string;
  deleted_at?: string;
}

export interface Perfil {
  id: string;
  empresa_id?: string;
  nombre_completo: string;
  telefono: string;
  rol: RolUsuario;
  avatar_url?: string;
  created_at: string;
  updated_at: string;
  ultimo_acceso?: string;
}

export interface UsuarioEmpresa {
  id: string;
  usuario_id: string;
  empresa_id: string;
  rol: RolUsuario;
  activo: boolean;
  created_at: string;
  updated_at: string;
}

export interface Invitacion {
  id: string;
  empresa_id: string;
  email: string;
  rol: RolUsuario;
  token: string;
  invitado_por?: string;
  aceptada: boolean;
  fecha_expiracion: string;
  created_at: string;
}

// Tipos para formularios
export interface RegistroUsuarioForm {
  nombre_completo: string;
  email: string;
  password: string;
  confirmPassword: string;
  telefono: string;
  rol_inicial: RolUsuario;
}

export interface EmpresaForm {
  nombre_empresa: string;
  rnc: string;
  tipo_empresa: TipoEmpresa;
  representante_legal: string;
  cedula_representante: string;
  direccion_empresa: string;
  correo_empresa: string;
  telefono_empresa: string;
  pagina_web?: string;
}

// Tipos combinados con relaciones
export interface PerfilConEmpresa extends Perfil {
  empresa?: Empresa;
}

export interface UsuarioConPerfil extends UsuarioEmpresa {
  perfil?: Perfil;
}

export interface OrgInstitution {
  id: string;
  org_id: string;
  nombre: string;
  rnc?: string | null;
  direccion?: string | null;
  contacto_nombre?: string | null;
  contacto_telefono?: string | null;
  contacto_email?: string | null;
  created_at: string;
  updated_at: string;
}

export interface Tender {
  id: string;
  org_id: string;
  titulo: string;
  institucion_id: string;
  num_proceso: string;
  modalidad?: string | null;
  moneda: string;
  fecha_publicacion?: string | null;
  fecha_cierre: string;
  estado: TenderEstado;
  observaciones?: string | null;
  responsable_id?: string | null;
  monto_total: string;
  presentacion_fecha?: string | null;
  adjudicacion_fecha?: string | null;
  cancelacion_fecha?: string | null;
  created_at: string;
  updated_at: string;
}

export interface TenderItem {
  id: string;
  tender_id: string;
  codigo_unspsc?: string | null;
  descripcion: string;
  unidad: string;
  cantidad: string;
  precio_unitario: string;
  impuestos: string;
  total: string;
  notas?: string | null;
  created_at: string;
  updated_at: string;
}

export interface TenderTimelineLog {
  id: string;
  tender_id: string;
  actor_user_id?: string | null;
  tipo_evento: TenderEvento;
  detalle_json: Record<string, unknown>;
  created_at: string;
}

export interface TenderWithItems extends Tender {
  tender_items?: TenderItem[];
  org_institutions?: OrgInstitution;
}

export interface TenderDetail extends TenderWithItems {
  timeline_log?: TenderTimelineLog[];
}

// Productos
export interface Product {
  id: string;
  org_id: string;
  nombre: string;
  descripcion?: string | null;
  codigo_unspsc?: string | null;
  categoria?: string | null;
  unidad: string;
  precio_base: string;
  impuesto_por_defecto: string;
  activo: boolean;
  created_at: string;
  updated_at: string;
}
