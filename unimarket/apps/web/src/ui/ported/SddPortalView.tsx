import {useState} from 'react';
import {Activity,ArrowLeft,ArrowRight,FileCode2,Layers,Presentation} from 'lucide-react';
import type {ActiveView} from './types';
const CRITERIA_DATA=[{"num": 1, "title": "Identificación del problema y requerimientos", "artifact": "docs/sdd/00-trazabilidad.md", "summary": "54 RF, 29 HU y 54 CA conservados.", "details": "Consulta el artefacto y su evidencia vigente. Este panel no ejecuta pruebas, no cambia permisos y no declara criterios completos."}, {"num": 2, "title": "Análisis y diseño del sistema", "artifact": "specs/002-first-delivery/data-model.md", "summary": "Diseño y backlog conservados; aceptación real pendiente.", "details": "Consulta el artefacto y su evidencia vigente. Este panel no ejecuta pruebas, no cambia permisos y no declara criterios completos."}, {"num": 3, "title": "Arquitectura de bajo y alto nivel", "artifact": "docs/architecture/00-arquitectura.md", "summary": "Monolito modular y arquitectura limpia; no se sustituye el backend.", "details": "Consulta el artefacto y su evidencia vigente. Este panel no ejecuta pruebas, no cambia permisos y no declara criterios completos."}, {"num": 4, "title": "Desarrollo basado en SDD", "artifact": ".specify/memory/constitution.md", "summary": "Spec, plan y tareas actuales; no se cambian estados desde el portal.", "details": "Consulta el artefacto y su evidencia vigente. Este panel no ejecuta pruebas, no cambia permisos y no declara criterios completos."}, {"num": 5, "title": "Pruebas unitarias e integración", "artifact": "tests/", "summary": "Jest e integración local con dobles; no equivalen a Supabase real.", "details": "Consulta el artefacto y su evidencia vigente. Este panel no ejecuta pruebas, no cambia permisos y no declara criterios completos."}, {"num": 6, "title": "Pruebas End to End", "artifact": "tests/e2e/", "summary": "Recorridos locales con proveedores interceptados.", "details": "Consulta el artefacto y su evidencia vigente. Este panel no ejecuta pruebas, no cambia permisos y no declara criterios completos."}, {"num": 7, "title": "Interfaz y experiencia de usuario", "artifact": "apps/web/src/", "summary": "Interfaz portada del ZIP con controladores existentes.", "details": "Consulta el artefacto y su evidencia vigente. Este panel no ejecuta pruebas, no cambia permisos y no declara criterios completos."}, {"num": 8, "title": "Escalabilidad del frontend y backend", "artifact": "docs/architecture/", "summary": "No se acredita capacidad real por compilar o usar Docker.", "details": "Consulta el artefacto y su evidencia vigente. Este panel no ejecuta pruebas, no cambia permisos y no declara criterios completos."}, {"num": 9, "title": "Escalabilidad de base de datos", "artifact": "docs/testing/evidencias/002-entorno-remoto.md", "summary": "T034 y validación funcional de RLS pendientes.", "details": "Consulta el artefacto y su evidencia vigente. Este panel no ejecuta pruebas, no cambia permisos y no declara criterios completos."}, {"num": 10, "title": "Configuración de dominio y/o subdominio, DNS y CDN", "artifact": "docs/deployment/", "summary": "Despliegue y configuración real pendientes según planificación.", "details": "Consulta el artefacto y su evidencia vigente. Este panel no ejecuta pruebas, no cambia permisos y no declara criterios completos."}, {"num": 11, "title": "Implementación de caché", "artifact": "apps/api/src/", "summary": "La caché actual no se reemplaza por la del ZIP.", "details": "Consulta el artefacto y su evidencia vigente. Este panel no ejecuta pruebas, no cambia permisos y no declara criterios completos."}, {"num": 12, "title": "CI/CD", "artifact": "../.github/workflows/ci.yml", "summary": "Ejecución compartida 11fdb4b, main, verify aprobado en 2 min 26 s; no acredita CD.", "details": "Consulta el artefacto y su evidencia vigente. Este panel no ejecuta pruebas, no cambia permisos y no declara criterios completos."}, {"num": 13, "title": "Pruebas de carga con k6", "artifact": "docs/testing/evidencias/", "summary": "No se acreditaron 2.000 VU ni se ejecuta carga desde este portal.", "details": "Consulta el artefacto y su evidencia vigente. Este panel no ejecuta pruebas, no cambia permisos y no declara criterios completos."}, {"num": 14, "title": "Código fuente y base de datos en GitHub", "artifact": "package.json", "summary": "Sin commit ni push de este incremento.", "details": "Consulta el artefacto y su evidencia vigente. Este panel no ejecuta pruebas, no cambia permisos y no declara criterios completos."}, {"num": 15, "title": "Informe final", "artifact": "docs/entregables/", "summary": "Borradores y evidencias; aceptación humana pendiente.", "details": "Consulta el artefacto y su evidencia vigente. Este panel no ejecuta pruebas, no cambia permisos y no declara criterios completos."}, {"num": 16, "title": "Presentación y dominio del tema", "artifact": "docs/entregables/", "summary": "Material de exposición; revisión y dominio se evalúan por personas.", "details": "Consulta el artefacto y su evidencia vigente. Este panel no ejecuta pruebas, no cambia permisos y no declara criterios completos."}];
export function SddPortalView({onNavigate}:{onNavigate(view:ActiveView):void}){const [tab,setTab]=useState<'criteria'|'live'|'slides'>('criteria');const [slideIdx,setSlideIdx]=useState(0);const currentSlide=CRITERIA_DATA[slideIdx]!;return (

    <div className="max-w-[1320px] mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <button
            type="button"
            onClick={() => onNavigate('inicio')}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-[#6B1222] hover:underline mb-2 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Volver al Marketplace
          </button>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#2D161A]">
            Ingeniería SDD (SpecKit) & Matriz de 16 Criterios
          </h1>
          <p className="text-sm text-[#6E5659] mt-1">
            Lista proporcionada por la usuaria; evidencia local y pendientes separados. T034 pendiente. No equivale a aprobar 16 criterios.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {[
            { id: 'criteria' as const, label: '16 Criterios', icon: Layers },
            { id: 'live' as const, label: 'Caché y Salud en Vivo', icon: Activity },
            { id: 'slides' as const, label: 'Modo Presentación', icon: Presentation },
          ].map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                  tab === t.id
                    ? 'bg-[#6B1222] text-white'
                    : 'bg-white border border-[#E0D6C8] text-[#2D161A] hover:bg-[#F9F6F1]'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* TAB 1: MATRIZ 16 CRITERIOS */}
      {tab === 'criteria' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {CRITERIA_DATA.map((item) => (
            <article key={item.num} className="bg-white rounded-2xl border border-[#E8DFD3] p-5 space-y-2.5">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <span className="w-8 h-8 rounded-lg bg-[#6B1222] text-[#E3B03B] font-mono text-xs font-bold flex items-center justify-center shrink-0 tabular-nums">
                    {String(item.num).padStart(2, '0')}
                  </span>
                  <h2 className="font-display text-base font-bold text-[#2D161A]">{item.title}</h2>
                </div>
                <span className="text-[10px] text-[#6E5659]">Consultar evidencia</span>
              </div>
              <p className="text-xs font-mono text-[#6B1222] bg-[#F9F6F1] px-2.5 py-1 rounded-md inline-block">
                {item.artifact}
              </p>
              <p className="text-sm text-[#2D161A]/90 leading-relaxed">{item.summary}</p>
            </article>
          ))}
        </div>
      )}

      {/* TAB 2: CACHE EN VIVO & ARQUITECTURA */}
      {tab==='live'&&<section className="bg-white rounded-2xl border border-[#E8DFD3] p-6"><h2 className="font-bold">Telemetría no conectada</h2><p>No hay endpoint de estadísticas de caché contratado para este portal. No se ejecuta carga ni se inventan tiempos, HIT/MISS o salud de Supabase.</p></section>}
      {tab === 'slides' && (
        <div className="bg-white rounded-2xl border border-[#E8DFD3] p-6 sm:p-10 space-y-6">
          <div className="flex items-center justify-between border-b border-[#F2ECE3] pb-4">
            <span className="text-xs font-mono font-bold text-[#6B1222] tabular-nums">
              DIAPOSITIVA {slideIdx + 1} / {CRITERIA_DATA.length}
            </span>
            <span className="text-xs font-semibold text-[#6E5659] flex items-center gap-1.5">
              <FileCode2 className="w-4 h-4 text-[#6B1222]" /> {currentSlide.artifact}
            </span>
          </div>

          <div className="py-4 space-y-4 max-w-3xl">
            <span className="inline-block px-3 py-1 rounded-lg bg-[#FDF3D7] text-[#6B1222] text-xs font-bold">
              Criterio N.º {currentSlide.num}
            </span>
            <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-[#2D161A]">
              {currentSlide.title}
            </h2>
            <p className="text-base font-medium text-[#2D161A] leading-relaxed">{currentSlide.summary}</p>
            <p className="text-sm text-[#6E5659] leading-relaxed bg-[#F9F6F1] p-4 rounded-xl border border-[#E8DFD3]">
              {currentSlide.details}
            </p>
          </div>

          <div className="flex items-center justify-between pt-4 border-t border-[#F2ECE3]">
            <button
              type="button"
              disabled={slideIdx === 0}
              onClick={() => setSlideIdx((i) => Math.max(0, i - 1))}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-[#E0D6C8] text-xs font-bold disabled:opacity-40 cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" /> Anterior
            </button>

            <div className="hidden sm:flex items-center gap-1">
              {CRITERIA_DATA.map((c, idx) => (
                <button
                  key={c.num}
                  type="button"
                  onClick={() => setSlideIdx(idx)}
                  aria-label={`Ir a diapositiva ${c.num}`}
                  className={`w-2.5 h-2.5 rounded-full transition-colors cursor-pointer ${
                    idx === slideIdx ? 'bg-[#6B1222]' : 'bg-[#E0D6C8]'
                  }`}
                />
              ))}
            </div>

            <button
              type="button"
              disabled={slideIdx === CRITERIA_DATA.length - 1}
              onClick={() => setSlideIdx((i) => Math.min(CRITERIA_DATA.length - 1, i + 1))}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#6B1222] text-white text-xs font-bold disabled:opacity-40 cursor-pointer"
            >
              Siguiente <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
);}
