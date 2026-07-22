'use client'
import { useEffect, useState } from 'react'
import { useRouter, usePathname } from 'next/navigation'
import Link from 'next/link'
import { supabase } from '@/lib/supabase'
import { StoreProvider } from '@/lib/store'
import Toasts from '@/components/Toasts'
import { LayoutGrid, ListOrdered, CalendarClock, PieChart, Loader2 } from 'lucide-react'

const tabs = [
  { href: '/app', icon: LayoutGrid, label: 'Inicio' },
  { href: '/app/movimientos', icon: ListOrdered, label: 'Movimientos' },
  { href: '/app/compromisos', icon: CalendarClock, label: 'Compromisos' },
  { href: '/app/patrimonio', icon: PieChart, label: 'Patrimonio' },
]

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter()
  const path = usePathname()
  const [ok, setOk] = useState(false)

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      if (!data.session) router.replace('/')
      else setOk(true)
    })
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => {
      if (!s) router.replace('/')
    })
    return () => sub.subscription.unsubscribe()
  }, [router])

  if (!ok) {
    return (
      <div className="min-h-dvh grid place-items-center">
        <Loader2 className="animate-spin text-accent" />
      </div>
    )
  }

  return (
    <StoreProvider>
      <div className="min-h-dvh max-w-md mx-auto pb-28">
        <Toasts />
        {children}
        <nav className="fixed bottom-0 inset-x-0 z-40 max-w-md mx-auto px-4 pb-5 pt-3
                        bg-gradient-to-t from-bg via-bg to-transparent">
          <div className="flex items-center justify-around h-[62px] rounded-3xl border border-line
                          bg-surface/92 backdrop-blur-xl">
            {tabs.map(({ href, icon: Icon, label }) => {
              const active = path === href
              return (
                <Link
                  key={href}
                  href={href}
                  className="flex flex-col items-center gap-1 px-3 transition active:scale-90"
                >
                  <Icon
                    size={21}
                    strokeWidth={active ? 2.4 : 1.8}
                    className={active ? 'text-accent' : 'text-muted'}
                  />
                  <span
                    className={`text-[10px] ${
                      active ? 'text-accent font-medium' : 'text-muted'
                    }`}
                  >
                    {label}
                  </span>
                </Link>
              )
            })}
          </div>
        </nav>
      </div>
    </StoreProvider>
  )
}
