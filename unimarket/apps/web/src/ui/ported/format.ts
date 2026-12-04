export const getInitials=(name:string)=>name.trim().split(/\s+/).map(x=>x[0]).slice(0,2).join('').toUpperCase()||'U';
export const formatSoles=(price:string|number|null)=>price===null?'Por cotizar':`S/ ${typeof price==='string'?price:Number(price).toFixed(2)}`;
