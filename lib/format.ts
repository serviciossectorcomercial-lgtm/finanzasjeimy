export const fmtCOP = (n: number) =>
  new Intl.NumberFormat('es-CO', {
    style: 'currency',
    currency: 'COP',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(n || 0)

export const fmtCorto = (n: number) => {
  const a = Math.abs(n)
  const s = n < 0 ? '-' : ''
  if (a >= 1_000_000) return `${s}$${(a / 1_000_000).toFixed(1)}M`
  if (a >= 1_000) return `${s}$${Math.round(a / 1_000)}k`
  return `${s}$${Math.round(a)}`
}

export const fmtFecha = (d: string) =>
  new Date(d + 'T00:00:00').toLocaleDateString('es-CO', {
    day: 'numeric',
    month: 'short',
  })

export const fmtFechaLarga = (d: string) =>
  new Date(d + 'T00:00:00').toLocaleDateString('es-CO', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  })

export const hoyISO = () => {
  const d = new Date()
  const off = d.getTimezoneOffset()
  return new Date(d.getTime() - off * 60000).toISOString().slice(0, 10)
}

export const diasHasta = (fecha: string) => {
  const hoy = new Date(hoyISO() + 'T00:00:00').getTime()
  const f = new Date(fecha + 'T00:00:00').getTime()
  return Math.round((f - hoy) / 86400000)
}

export const parseMonto = (s: string) => {
  const limpio = s.replace(/[^\d]/g, '')
  return limpio ? parseInt(limpio, 10) : 0
}

export const miles = (s: string) => {
  const n = parseMonto(s)
  return n ? n.toLocaleString('es-CO') : ''
}

export const PERIODOS: Record<string, string> = {
  unico: 'Único',
  semanal: 'Semanal',
  quincenal: 'Quincenal',
  mensual: 'Mensual',
  bimestral: 'Bimestral',
  trimestral: 'Trimestral',
  semestral: 'Semestral',
  anual: 'Anual',
}
