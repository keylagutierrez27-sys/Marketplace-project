import type {ReactNode} from 'react';
import {BookOpen,Wrench,GraduationCap,Check} from 'lucide-react';
export type PublishKind='product'|'service'|'tutoring';
export function PublishTypes({kind,choose,disabled=false}:{kind:PublishKind;choose?:((kind:PublishKind)=>void)|undefined;disabled?:boolean}){
 return <div className="grid grid-cols-1 sm:grid-cols-3 gap-3" role="group" aria-label="Tipo de publicación">{[{id:'product' as const,icon:BookOpen,title:'Producto',desc:'Libros, separatas, equipos, materiales.'},{id:'service' as const,icon:Wrench,title:'Servicio',desc:'Diseño, impresiones, desarrollo web.'},{id:'tutoring' as const,icon:GraduationCap,title:'Tutoría',desc:'Sesiones académicas individuales o grupales.'}].map(opt=>{const Icon=opt.icon,active=kind===opt.id;return <button key={opt.id} type="button" disabled={disabled} aria-pressed={active} onClick={()=>choose?.(opt.id)} className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer ${active?'border-[#6B1222] bg-[#FDF3D7]/35 ring-1 ring-[#6B1222]':'border-[#E0D6C8] hover:border-[#6B1222]/40'}`}><div className="flex items-center justify-between"><Icon className="w-5 h-5 text-[#6B1222]"/>{active&&<Check className="w-4 h-4 text-[#6B1222]"/>}</div><p className="mt-2 font-bold text-sm text-[#2D161A]">{opt.title}</p><p className="text-xs text-[#6E5659] mt-0.5">{opt.desc}</p></button>;})}</div>;
}
export function PublishLayout({step:zeroStep,title,children,preview,backTo}:{step:number;title:string;children:ReactNode;preview:ReactNode;backTo?(step:number):void}){const step=zeroStep+1;return (
    <div className="w-full pb-12">
      {/* Banner superior */}
      <section className="relative bg-[#520C19] text-white overflow-hidden">
        <img
          src="/reference-unimarket/hero_unsch_campus_1796402114549.jpg"
          alt="Campus UNSCH"
          className="absolute inset-0 w-full h-full object-cover opacity-40"
        />
        <div className="relative max-w-[1220px] mx-auto px-4 sm:px-6 py-7">
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold">
            Publicar en Uni<span className="text-[#E3B03B]">Market</span>
          </h1>
          <p className="text-sm text-white/85 mt-1">Comparte lo que ofreces con la comunidad UNSCH.</p>
        </div>
      </section>

      <div className="max-w-[1220px] mx-auto px-4 sm:px-6 pt-7 space-y-6">
        {/* Stepper 3 pasos */}
        <div className="flex flex-wrap items-center justify-center gap-3 sm:gap-8">
          {[
            { num: 1, label: 'Tipo y detalles' },
            { num: 2, label: 'Fotos' },
            { num: 3, label: 'Revisar' },
          ].map((s) => {
            const active = step === s.num;
            const completed = step > s.num;
            return (
              <button
                key={s.num}
                type="button"
                aria-current={active?'step':undefined} aria-disabled={!completed} onClick={()=>{if(completed)backTo?.(s.num-1);}}
                className={`flex items-center gap-2.5 px-4 py-2 rounded-full text-sm font-semibold transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#6B1222] text-white'
                    : completed
                      ? 'bg-[#E6F4EC] text-[#1D7A46]'
                      : 'bg-[#EDE6DC] text-[#6E5659]'
                }`}
              >
                <span className="w-6 h-6 rounded-full bg-white/90 text-[#2D161A] text-xs font-bold flex items-center justify-center">
                  {completed ? <Check className="w-3.5 h-3.5 text-[#1D7A46]" /> : s.num}
                </span>
                <span className="whitespace-nowrap">{s.label}</span>
              </button>
            );
          })}
        </div>

<h2 className="text-lg font-bold">{title}</h2><div className="grid grid-cols-1 lg:grid-cols-[1.45fr_1fr] gap-7 items-start"><div>{children}</div><aside className="bg-white rounded-2xl border border-[#E8DFD3] p-5 space-y-4 preview-card"><h2 className="font-display text-lg font-bold text-[#2D161A]">Vista previa</h2><p className="text-xs text-[#6E5659]">Así se verá tu publicación en UniMarket. Vista previa no significa guardado.</p>{preview}</aside></div></div></div>);}
