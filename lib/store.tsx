'use client'
import {
  createContext, useContext, useEffect, useState, useCallback, useRef, ReactNode,
} from 'react'
import { supabase } from './supabase'
import type {
  Cuenta, Categoria, Etiqueta, Transaccion, Compromiso, Deuda, Activo, Notificacion, Perfil,
} from './types'

type Toast = { id: number; titulo: string; mensaje: string; tipo: string }

type Store = {
  perfil: Perfil | null
  cuentas: Cuenta[]
  categorias: Categoria[]
  etiquetas: Etiqueta[]
  transacciones: Transaccion[]
  compromisos: Compromiso[]
  deudas: Deuda[]
  activos: Activo[]
  notificaciones: Notificacion[]
  toasts: Toast[]
  cargando: boolean
  userId: string | null
  refrescar: () => Promise<void>
  refrescarSaldos: () => Promise<void>
  quitarToast: (id: number) => void
  pushToast: (t: Omit<Toast, 'id'>) => void
}

const Ctx = createContext<Store | null>(null)
export const useStore = () => {
  const c = useContext(Ctx)
  if (!c) throw new Error('useStore fuera del Provider')
  return c
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [userId, setUserId] = useState<string | null>(null)
  const [perfil, setPerfil] = useState<Perfil | null>(null)
  const [cuentas, setCuentas] = useState<Cuenta[]>([])
  const [categorias, setCategorias] = useState<Categoria[]>([])
  const [etiquetas, setEtiquetas] = useState<Etiqueta[]>([])
  const [transacciones, setTransacciones] = useState<Transaccion[]>([])
  const [compromisos, setCompromisos] = useState<Compromiso[]>([])
  const [deudas, setDeudas] = useState<Deuda[]>([])
  const [activos, setActivos] = useState<Activo[]>([])
  const [notificaciones, setNotificaciones] = useState<Notificacion[]>([])
  const [toasts, setToasts] = useState<Toast[]>([])
  const [cargando, setCargando] = useState(true)
  const primeraCarga = useRef(true)

  const pushToast = useCallback((t: Omit<Toast, 'id'>) => {
    const id = Date.now() + Math.random()
    setToasts((p) => [...p, { ...t, id }])
    setTimeout(() => setToasts((p) => p.filter((x) => x.id !== id)), 4000)
  }, [])

  const quitarToast = useCallback(
    (id: number) => setToasts((p) => p.filter((x) => x.id !== id)),
    []
  )

  const refrescarSaldos = useCallback(async () => {
    const { data } = await supabase
      .from('v_saldos_cuentas')
      .select('*')
      .eq('activa', true)
    if (data) setCuentas(data as Cuenta[])
  }, [])

  const refrescar = useCallback(async () => {
    const { data: s } = await supabase.auth.getUser()
    if (!s.user) { setCargando(false); return }
    const uid = s.user.id
    setUserId(uid)

    const [p, c, cat, et, tr, cp, de, ac, no] = await Promise.all([
      supabase.from('profiles').select('*').eq('id', uid).single(),
      supabase.from('v_saldos_cuentas').select('*').eq('activa', true),
      supabase.from('categorias').select('*').order('nombre'),
      supabase.from('etiquetas').select('*').order('nombre'),
      supabase.from('transacciones').select('*').order('fecha', { ascending: false })
        .order('created_at', { ascending: false }).limit(500),
      supabase.from('compromisos').select('*').eq('activo', true).order('proxima_fecha'),
      supabase.from('deudas').select('*').order('estado').order('fecha_vencimiento'),
      supabase.from('activos').select('*').order('valor_actual', { ascending: false }),
      supabase.from('notificaciones').select('*')
        .order('created_at', { ascending: false }).limit(50),
    ])

    if (p.data) setPerfil(p.data as Perfil)
    if (c.data) setCuentas(c.data as Cuenta[])
    if (cat.data) setCategorias(cat.data as Categoria[])
    if (et.data) setEtiquetas(et.data as Etiqueta[])
    if (tr.data) setTransacciones(tr.data as Transaccion[])
    if (cp.data) setCompromisos(cp.data as Compromiso[])
    if (de.data) setDeudas(de.data as Deuda[])
    if (ac.data) setActivos(ac.data as Activo[])
    if (no.data) setNotificaciones(no.data as Notificacion[])
    setCargando(false)
  }, [])

  useEffect(() => { refrescar() }, [refrescar])

  // ---- Realtime ----
  useEffect(() => {
    if (!userId) return
    const f = `user_id=eq.${userId}`

    const ch = supabase
      .channel('finanzas-rt')
      .on('postgres_changes',
        { event: '*', schema: 'public', table: 'transacciones', filter: f },
        (payload) => {
          const n = payload.new as Transaccion
          const o = payload.old as Transaccion
          if (payload.eventType === 'INSERT') {
            setTransacciones((p) => (p.some((x) => x.id === n.id) ? p : [n, ...p]))
          } else if (payload.eventType === 'UPDATE') {
            setTransacciones((p) => p.map((x) => (x.id === n.id ? n : x)))
          } else if (payload.eventType === 'DELETE') {
            setTransacciones((p) => p.filter((x) => x.id !== o.id))
          }
          refrescarSaldos()
        })
      .on('postgres_changes',
        { event: '*', schema: 'public', table: 'cuentas', filter: f },
        () => refrescarSaldos())
      .on('postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'notificaciones', filter: f },
        (payload) => {
          const n = payload.new as Notificacion
          setNotificaciones((p) => (p.some((x) => x.id === n.id) ? p : [n, ...p]))
          if (!primeraCarga.current) {
            pushToast({ titulo: n.titulo, mensaje: n.mensaje || '', tipo: n.tipo })
          }
        })
      .on('postgres_changes',
        { event: '*', schema: 'public', table: 'compromisos', filter: f },
        async () => {
          const { data } = await supabase.from('compromisos').select('*')
            .eq('activo', true).order('proxima_fecha')
          if (data) setCompromisos(data as Compromiso[])
        })
      .on('postgres_changes',
        { event: '*', schema: 'public', table: 'deudas', filter: f },
        async () => {
          const { data } = await supabase.from('deudas').select('*')
            .order('estado').order('fecha_vencimiento')
          if (data) setDeudas(data as Deuda[])
        })
      .on('postgres_changes',
        { event: '*', schema: 'public', table: 'activos', filter: f },
        async () => {
          const { data } = await supabase.from('activos').select('*')
            .order('valor_actual', { ascending: false })
          if (data) setActivos(data as Activo[])
        })
      .subscribe()

    const t = setTimeout(() => { primeraCarga.current = false }, 1500)
    return () => { clearTimeout(t); supabase.removeChannel(ch) }
  }, [userId, pushToast, refrescarSaldos])

  return (
    <Ctx.Provider value={{
      perfil, cuentas, categorias, etiquetas, transacciones, compromisos,
      deudas, activos, notificaciones, toasts, cargando, userId,
      refrescar, refrescarSaldos, quitarToast, pushToast,
    }}>
      {children}
    </Ctx.Provider>
  )
}
