import type {ReactNode} from 'react';import {Calendar,Check,Clock,Monitor} from 'lucide-react';import {getInitials,formatSoles} from './format';
export function PaymentRegisterFrame({form,image,title,amount,onBack,sellerName,sellerSchool,modality,scheduled}:{form:ReactNode;image:ReactNode;title:string;amount:string;sellerName:string;sellerSchool:string;modality:string;scheduled:string;onBack():void}){return (

    <div className="payment-register-view max-w-[1220px] mx-auto px-4 sm:px-6 py-8 space-y-6">
      <nav className="text-xs text-[#6E5659] flex items-center gap-2">
        <button type="button" onClick={onBack} className="hover:text-[#6B1222] cursor-pointer">
          Mis acuerdos
        </button>
        <span>/</span>
        <span className="font-semibold text-[#6B1222]">Registrar pago</span>
      </nav>

      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#2D161A]">Registra tu pago</h1>
        <p className="text-sm text-[#6E5659] mt-1">
          Adjunta tu comprobante para que {sellerName} pueda verificarlo.
        </p>
      </div>

      {/* Stepper */}
      <div className="flex flex-wrap items-center justify-center gap-4 sm:gap-8 py-2">
        <div className="flex items-center gap-2 px-4 py-2 rounded-full bg-[#E6F4EC] text-[#1D7A46] text-xs font-bold">
          <Check className="w-4 h-4" />
          <span>1. Solicitud aceptada</span>
        </div>
        <div className="flex items-center gap-2 px-4 py-2 rounded-full bg-[#FDF3D7] border border-[#E3B03B] text-[#2D161A] text-xs font-bold">
          <span className="w-5 h-5 rounded-full bg-[#6B1222] text-white flex items-center justify-center">2</span>
          <span>2. Registrar pago</span>
        </div>
        <div className="flex items-center gap-2 px-4 py-2 rounded-full bg-[#EDE6DC] text-[#6E5659] text-xs font-semibold">
          <span className="w-5 h-5 rounded-full bg-white text-[#6E5659] flex items-center justify-center">3</span>
          <span>3. Confirmación</span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[1.45fr_1fr] gap-7 items-start">
        <div>{form}</div>

        {/* Resumen del acuerdo */}
        <aside className="space-y-4">
          <div className="bg-white rounded-2xl border border-[#E8DFD3] p-5 space-y-4">
            <h3 className="font-display text-base font-bold text-[#2D161A]">Resumen del acuerdo</h3>
            {image}
            <p className="font-display font-bold text-base text-[#2D161A]">{title}</p>

            <div className="flex items-center gap-2.5 text-sm">
              <span className="w-8 h-8 rounded-full bg-[#6B1222] text-white text-xs font-bold flex items-center justify-center">
                {getInitials(sellerName)}
              </span>
              <div>
                <p className="font-bold text-[#2D161A]">{sellerName}</p>
                <p className="text-xs text-[#6E5659]">{sellerSchool}</p>
              </div>
            </div>

            <div className="space-y-2 text-xs text-[#2D161A] pt-2 border-t border-[#F2ECE3]">
              <p className="flex items-center gap-2">
                <Calendar className="w-4 h-4 text-[#6B1222]" />
                <span>{scheduled || 'Horario acordado'}</span>
              </p>
              <p className="flex items-center gap-2">
                <Monitor className="w-4 h-4 text-[#6B1222]" />
                <span>Modalidad {modality || 'Campus UNSCH'}</span>
              </p>
            </div>

            <div className="rounded-xl bg-[#E3B03B] text-[#2D161A] py-2.5 px-4 text-center font-extrabold text-base tabular-nums">
              Total: {formatSoles(amount)}
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-[#E8DFD3] p-5 space-y-2">
            <h4 className="font-display text-sm font-bold text-[#2D161A] flex items-center gap-2">
              <Clock className="w-4 h-4 text-[#6B1222]" /> ¿Qué sigue?
            </h4>
            <p className="text-xs text-[#6E5659] leading-relaxed">
              La respuesta manual del receptor en esta demo no verifica dinero. La reserva y la entrega conservan sus propias reglas y permisos.
            </p>
          </div>
        </aside>
      </div>
    </div>
);}
