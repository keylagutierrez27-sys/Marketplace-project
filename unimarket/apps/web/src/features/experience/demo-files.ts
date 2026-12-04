// Resource guard for the MEMORY DEMO, not an approved Storage policy (DP-08).
export const DEMO_IMAGE_MAX_BYTES=5*1024*1024;
export const demoImageRule='PNG/JPEG, hasta 5 MiB por imagen: límite técnico de la demo; política real pendiente (DP-08).';
export function validateDemoImages(files:readonly File[]):void {
 for(const file of files){
  if(!['image/png','image/jpeg','image/jfif','image/pjpeg','application/octet-stream',''].includes(file.type)||!(/\.(png|jfif|jpe?g)$/i.test(file.name)))throw new Error('La demo solo admite imágenes PNG/JPEG con extensión y tipo compatibles.');
  if(file.size<=0||!Number.isSafeInteger(file.size))throw new Error('La imagen está vacía o su tamaño no es válido.');
  if(file.size>DEMO_IMAGE_MAX_BYTES)throw new Error('La imagen supera el límite técnico de 5 MiB de esta demo; no se añadió.');
 }
}
export function validateDemoReceipt(file:File|null):void {
 if(!file)return;
 if(file.type==='application/pdf'&&/\.pdf$/i.test(file.name)){
  if(file.size<=0||!Number.isSafeInteger(file.size)||file.size>DEMO_IMAGE_MAX_BYTES)throw new Error('El comprobante está vacío o supera el límite técnico de 5 MiB de la demo.');
 }else validateDemoImages([file]);
}
