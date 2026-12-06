import type {ReactNode} from 'react';import {QrCode} from 'lucide-react';
export function PaymentSettingsFrame({form,method,holder,destination,sharingAvailable=true}:{form:ReactNode;method:string;holder:string;destination:string;sharingAvailable?:boolean}){return (

            <div className="space-y-6">
              <div>
                <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#2D161A]">
                  Configura tus pagos P2P
                </h1>
                <p className="text-sm text-[#6E5659]">Demostración: no se procesa ni confirma dinero. Usa solo datos ficticios.</p>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-[1.35fr_1fr] gap-6 items-start">
                <div>{form}</div>

                <div className="payment-preview space-y-4">
                  <div className="bg-white rounded-2xl border border-[#E8DFD3] p-5 space-y-3">
                    <h3 className="font-display text-base font-bold text-[#2D161A]">{sharingAvailable?'Así verán tu medio de pago':'Tu configuración privada'}</h3>
                    <span className="inline-block px-2.5 py-0.5 rounded bg-[#E3B03B] text-[#2D161A] text-xs font-bold">
                      Pago directo · {method}
                    </span>
                    <div className="text-sm">
                      <p className="font-bold text-[#2D161A]">{holder || 'Sin titular'}</p>
                      <p className="font-mono text-[#6E5659]">{destination || '9XX XXX XXX'}</p>
                    </div>
                    <div className="h-36 rounded-xl bg-[#F2ECE3] flex flex-col items-center justify-center text-[#6E5659]">
                      <QrCode className="w-8 h-8 mb-1 opacity-60"/><span className="text-xs">QR no integrado; no hay archivo guardado.</span>
                    </div>
                  </div>

                  <div className="bg-white rounded-2xl border border-[#E8DFD3] p-5 space-y-2.5">
                    <h3 className="font-display text-base font-bold text-[#2D161A]">¿Cómo funciona?</h3>
                    {[
                      '1. Acepta una solicitud de compra o tutoría',
                      '2. Coordina el pago externo por el medio acordado',
                      '3. Revisa el reporte; la aplicación no verifica dinero',
                    ].map((stepText) => (
                      <p key={stepText} className="text-xs font-medium text-[#2D161A] bg-[#F9F6F1] px-3 py-2 rounded-lg">
                        {stepText}
                      </p>
                    ))}
                  </div>
                </div>
              </div>
            </div>
);}
