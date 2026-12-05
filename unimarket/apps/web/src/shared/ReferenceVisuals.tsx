import type { ReactNode } from 'react';
/** Supplied ZIP assets: presentation only, never stored as user uploads. */
export const referenceAssets = {
 campus:'/reference-unimarket/hero_unsch_campus_1796402114549.jpg',
 calculus:'/reference-unimarket/product_calculus_book_1796402114725.jpg',
 notes:'/reference-unimarket/product_physics_notes_1796402115403.jpg',
 technology:'/reference-unimarket/product_tech_gear_1796402115310.jpg',
 tutoring:'/reference-unimarket/tutoria_calculo_virtual_1796402116326.jpg',
 design:'/reference-unimarket/service_design_web_1796402116021.jpg',
} as const;
export function ReferenceImage({kind='calculus'}:{kind?:Exclude<keyof typeof referenceAssets,'campus'>}) {
 return <figure className="reference-image"><img src={referenceAssets[kind]} alt="Recurso ilustrativo del diseño de referencia; no es una fotografía subida por el oferente" loading="lazy"/><figcaption>Imagen ilustrativa · demo</figcaption></figure>;
}
export function CampusHero({title,description,children,compact=false}:{title:ReactNode;description:string;children?:ReactNode;compact?:boolean}) {
 return <div className={`zip-hero${compact?' compact':''}`}><img className="zip-campus" src={referenceAssets.campus} alt="" aria-hidden="true"/><div className="zip-hero-copy"><h1>{title}</h1><p>{description}</p>{children}</div></div>;
}
