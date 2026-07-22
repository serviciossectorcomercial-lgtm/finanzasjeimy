'use client'
import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabase'
import { Wallet, Loader2, Eye, EyeOff } from 'lucide-react'

export default function Login() {
  const router = useRouter()
  const [email, setEmail] = useState('')
  const [pass, setPass] = useState('')
  const [ver, setVer] = useState(false)
  const [err, setErr] = useState('')
  const [loading, setLoading] = useState(false)
  const [check, setCheck] = useState(true)

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) router.replace('/app')
      else setCheck(false)
    })
  }, [router])

  const entrar = async () => {
    setLoading(true)
    setErr('')
    const { error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password: pass,
    })
    if (error) {
      setErr('Correo o contraseña incorrectos')
      setLoading(false)
    } else {
      router.replace('/app')
    }
  }

  if (check) {
    return (
      <div className="min-h-dvh grid place-items-center">
        <Loader2 className="animate-spin text-accent" />
      </div>
    )
  }

  return (
    <main className="min-h-dvh flex flex-col justify-center px-6 max-w-md mx-auto">
      <div className="mb-10 anim-up">
        <div
          className="w-16 h-16 rounded-[20px] grid place-items-center mb-7"
          style={{ background: 'linear-gradient(135deg,#A78BFA,#6366F1)' }}
        >
          <Wallet size={28} className="text-white" strokeWidth={2.2} />
        </div>
        <h1 className="text-[34px] leading-tight font-semibold tracking-tight">
          Hola de nuevo
        </h1>
        <p className="text-muted mt-1.5">Tus finanzas, en orden.</p>
      </div>

      <div className="space-y-3 anim-up" style={{ animationDelay: '.06s' }}>
        <input
          type="email"
          inputMode="email"
          autoCapitalize="none"
          autoComplete="email"
          placeholder="Correo"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="field"
        />
        <div className="relative">
          <input
            type={ver ? 'text' : 'password'}
            autoComplete="current-password"
            placeholder="Contraseña"
            value={pass}
            onChange={(e) => setPass(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && email && pass && entrar()}
            className="field pr-14"
          />
          <button
            onClick={() => setVer(!ver)}
            className="absolute right-4 top-1/2 -translate-y-1/2 text-muted"
            type="button"
            aria-label="Mostrar contraseña"
          >
            {ver ? <EyeOff size={19} /> : <Eye size={19} />}
          </button>
        </div>

        {err && <p className="text-neg text-sm px-1">{err}</p>}

        <button
          onClick={entrar}
          disabled={loading || !email || !pass}
          className="w-full h-14 rounded-2xl font-semibold text-bg disabled:opacity-40
                     grid place-items-center transition active:scale-[0.98] mt-1"
          style={{ background: 'linear-gradient(135deg,#A78BFA,#818CF8)' }}
        >
          {loading ? <Loader2 className="animate-spin" size={20} /> : 'Entrar'}
        </button>
      </div>

      <p className="text-center text-muted text-xs mt-10">
        Control financiero personal
      </p>
    </main>
  )
}
