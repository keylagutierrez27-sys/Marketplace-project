// Shared local-only CA validation. No CLI, network, SQL or environment loader.
import {readFile} from 'node:fs/promises';
import path from 'node:path';
import {createHash,X509Certificate} from 'node:crypto';
export const CA_FAILURE_CATEGORIES=Object.freeze(['ca_path_quoted','ca_path_invalid','ca_path_unavailable','ca_hash_invalid','ca_hash_mismatch',
 'ca_pem_invalid','ca_not_valid','ca_dates_invalid','ca_not_yet_valid','ca_expired','ca_input_invalid','ca_validator_unavailable']);
function fail(category){throw Object.assign(new Error(category),{category});}
export async function validatePublicCa({caPath,caSha256}={}, {reader=readFile,parse=bytes=>new X509Certificate(bytes),now=Date.now}={}){
 if(typeof caPath!=='string'||caPath.length===0)fail('ca_path_invalid');
 if(/^["']|["']$/.test(caPath))fail('ca_path_quoted');
 // Do not silently strip spaces/quotes or resolve UNC/network URLs.
 if(caPath!==caPath.trim()||/[\r\n\0"]/.test(caPath)||/^[/\\]{2}/.test(caPath)||
    !(/^[A-Za-z]:[/\\]/.test(caPath)||/^\/(?!\/)/.test(caPath))||caPath.split(/[/\\]/).includes('..')||
    !['.pem','.crt','.cer'].includes(path.win32.extname(caPath).toLowerCase()))fail('ca_path_invalid');
 if(typeof caSha256!=='string'||!/^[a-fA-F0-9]{64}$/.test(caSha256))fail('ca_hash_invalid');
 let raw;try{raw=await reader(caPath);}catch{fail('ca_path_unavailable');}
 if(!Buffer.isBuffer(raw))fail('ca_pem_invalid');
 if(createHash('sha256').update(raw).digest('hex')!==caSha256.toLowerCase())fail('ca_hash_mismatch');
 const text=raw.toString('utf8').replace(/^\uFEFF/,'');
 if(text.includes('PRIVATE KEY')||(text.match(/-----BEGIN CERTIFICATE-----/g)??[]).length!==1||
    !/^\s*-----BEGIN CERTIFICATE-----\s+[A-Za-z0-9+/=\r\n\t ]+-----END CERTIFICATE-----\s*$/.test(text))fail('ca_pem_invalid');
 let certificate;try{certificate=parse(raw);}catch{fail('ca_pem_invalid');}
 if(certificate.ca!==true)fail('ca_not_valid');
 const start=Date.parse(certificate.validFrom),end=Date.parse(certificate.validTo),time=now();
 if(!Number.isFinite(start)||!Number.isFinite(end)||!Number.isFinite(time)||end<=start)fail('ca_dates_invalid');
 if(time<start)fail('ca_not_yet_valid');
 if(time>=end)fail('ca_expired');
 return {category:'ca_valid',stage:'local_ca_validation',exitCode:0,hashMatches:true,certificateAuthority:true,withinValidity:true,remoteAttempted:false};
}
export async function diagnosePublicCa(input,dependencies){
 try{return await validatePublicCa(input,dependencies);}catch(e){
  return {category:CA_FAILURE_CATEGORIES.includes(e?.category)?e.category:'ca_validator_unavailable',stage:'local_ca_validation',exitCode:1,remoteAttempted:false};
 }
}
