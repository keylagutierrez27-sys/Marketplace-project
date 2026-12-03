import {diagnosePublicCa} from './ca-validation.mjs';
let result;
try{
 if(process.argv.length!==2)throw new Error();
 let text='';for await(const part of process.stdin){text+=part;if(text.length>16000)throw new Error();}
 const input=JSON.parse(text);
 if(!input||Array.isArray(input)||Object.keys(input).length!==2||!Object.hasOwn(input,'caPath')||!Object.hasOwn(input,'caSha256'))throw new Error();
 result=await diagnosePublicCa(input);
}catch{result={category:'ca_input_invalid',stage:'local_ca_validation',exitCode:1,remoteAttempted:false};}
process.stdout.write(JSON.stringify(result));
process.exitCode=result.exitCode;
