import type {ReactNode} from 'react';
import {ClipboardCheck,GraduationCap,ShoppingCart} from 'lucide-react';
/** Original ZIP authentication composition. Auth handlers remain in the existing feature components. */
export function AuthLayout({mode,children}:{mode:'login'|'registro';children:ReactNode}){return (
    <div className="min-h-[calc(100vh-4rem)] grid grid-cols-1 lg:grid-cols-2">
      {/* Columna izquierda: Campus UNSCH */}
      <div className="relative bg-[#520C19] text-white p-8 sm:p-12 flex flex-col justify-between overflow-hidden">
        <img
          src="/reference-unimarket/hero_unsch_campus_1796402114549.jpg"
          alt="Puerta principal UNSCH"
          className="absolute inset-0 w-full h-full object-cover opacity-50"
        />
        <div
          className="absolute inset-0"
          style={{
            background: 'linear-gradient(135deg, rgba(82,12,25,0.92) 0%, rgba(107,18,34,0.75) 100%)',
          }}
        />
        <div className="relative max-w-md space-y-6 my-auto">
          <h1 className="font-display text-3xl sm:text-4xl font-extrabold leading-tight text-balance">
            {mode === 'login' ? (
              <>
                Tu comunidad. <br />
                Tu <span className="text-[#E3B03B]">mercado.</span>
              </>
            ) : (
              <>
                Forma parte de <span className="text-[#E3B03B]">UniMarket</span>
              </>
            )}
          </h1>
          <p className="text-sm sm:text-base text-white/90 leading-relaxed">
            Conecta con integrantes de la comunidad de la Universidad Nacional de San Cristóbal de Huamanga para comprar,
            vender y aprender.
          </p>

          <div className="space-y-4 pt-2">
            {[
              { icon: ShoppingCart, text: 'Publica productos y servicios estudiantiles' },
              { icon: GraduationCap, text: 'Encuentra tutorías académicas por escuela' },
              { icon: ClipboardCheck, text: 'Gestiona tus solicitudes y pagos P2P Yape/Plin' },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.text} className="flex items-center gap-3.5">
                  <span className="w-10 h-10 rounded-xl bg-white/95 text-[#6B1222] flex items-center justify-center shrink-0">
                    <Icon className="w-5 h-5" />
                  </span>
                  <span className="text-sm font-medium">{item.text}</span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

<div className="bg-[#F9F6F1] p-6 sm:p-10 flex items-center justify-center"><div className="w-full max-w-md bg-white rounded-2xl border border-[#E8DFD3] p-6 sm:p-8 shadow-sm space-y-5">{children}</div></div></div>);}
