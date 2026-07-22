'use client'
import { useEffect, ReactNode } from 'react'
import { X } from 'lucide-react'

export default function Sheet({
  abierto, cerrar, titulo, children,
}: {
  abierto: boolean
  cerrar: () => void
  titulo: string
  children: ReactNode
}) {
  useEffect(() => {
    if (abierto) document.body.style.overflow = 'hidden'
    else document.body.style.overflow = ''
    return () => { document.body.style.overflow = '' }
  }, [abierto])

  if (!abierto) return null

  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center">
      <div className="absolute inset-0 bg-black/65 backdrop-blur-sm anim-fade" onClick={cerrar} />
      <div
        className="relative w-full max-w-md anim-sheet rounded-t-[30px] border-t border-x border-line
                   bg-surface max-h-[92dvh] flex flex-col"
      >
        <div className="pt-3 pb-1 grid place-items-center shrink-0">
          <div className="w-10 h-1 rounded-full bg-line" />
        </div>
        <div className="flex items-center justify-between px-6 py-3 shrink-0">
          <h2 className="text-lg font-semibold">{titulo}</h2>
          <button
            onClick={cerrar}
            className="w-9 h-9 rounded-full grid place-items-center bg-surface2 text-muted"
          >
            <X size={17} />
          </button>
        </div>
        <div className="px-6 pb-8 overflow-y-auto no-scrollbar flex-1">{children}</div>
      </div>
    </div>
  )
}
