export type Cuenta = {
  id: string
  user_id?: string
  nombre: string
  tipo: string
  saldo_inicial?: number
  color: string
  icono: string
  activa: boolean
  orden?: number
  saldo_actual?: number
}

export type Categoria = {
  id: string
  nombre: string
  tipo: 'ingreso' | 'gasto'
  color: string
  icono?: string
}

export type Etiqueta = { id: string; nombre: string; color: string }

export type Transaccion = {
  id: string
  user_id?: string
  cuenta_id: string
  cuenta_destino_id: string | null
  categoria_id: string | null
  tipo: 'ingreso' | 'gasto' | 'transferencia'
  monto: number
  descripcion: string | null
  fecha: string
  compromiso_id: string | null
  created_at: string
}

export type Compromiso = {
  id: string
  nombre: string
  monto: number
  categoria_id: string | null
  cuenta_id: string | null
  periodicidad: string
  dia_vencimiento: number | null
  proxima_fecha: string
  aviso_dias_antes: number
  activo: boolean
}

export type Deuda = {
  id: string
  nombre: string
  acreedor: string | null
  monto_total: number
  monto_pagado: number
  tasa_interes?: number
  fecha_vencimiento: string | null
  estado: string
  notas: string | null
}

export type Activo = {
  id: string
  nombre: string
  tipo: string
  valor_actual: number
  fecha_valoracion?: string
  notas?: string | null
}

export type Notificacion = {
  id: string
  tipo: string
  titulo: string
  mensaje: string | null
  leida: boolean
  ref_id: string | null
  created_at: string
}

export type Perfil = {
  id: string
  nombre: string
  rol: string
  moneda: string
}
