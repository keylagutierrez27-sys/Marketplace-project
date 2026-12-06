export interface ProfileInput { name: string; school: string; description: string }
export interface Profile extends ProfileInput { user_id: string; email_verified: boolean }
export class ProfileFailure extends Error {
  readonly safe = true;
  constructor(readonly code: 'validation_failed'|'not_found'|'provider_unavailable', readonly fields: string[] = []) { super('Perfil no disponible.'); }
}
export function profileInput(input: unknown): ProfileInput {
  if (!input || typeof input !== 'object' || Array.isArray(input)) throw new ProfileFailure('validation_failed',['body']);
  const raw=input as Record<string,unknown>;
  if(Object.keys(raw).some(k=>!['name','school','description'].includes(k)))throw new ProfileFailure('validation_failed',['body']);
  const result: Record<string,string>={};
  for(const [key,max] of Object.entries({name:160,school:80,description:5000})) {
    if(typeof raw[key]!=='string')throw new ProfileFailure('validation_failed',['body']);
    const value=(raw[key] as string).replace(/^ +| +$/g,'');
    if((key!=='description'&&!value)||[...value].length>max||/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(value))throw new ProfileFailure('validation_failed',['body']);
    result[key]=value;
  }
  return result as unknown as ProfileInput;
}
export function profileDto(raw: unknown): Profile {
  if(!raw||typeof raw!=='object')throw new ProfileFailure('provider_unavailable');
  const r=raw as Profile;
  if(!/^[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(r.user_id)||typeof r.email_verified!=='boolean')throw new ProfileFailure('provider_unavailable');
  try{return {...profileInput({name:r.name,school:r.school,description:r.description}),user_id:r.user_id,email_verified:r.email_verified};}catch{throw new ProfileFailure('provider_unavailable');}
}
