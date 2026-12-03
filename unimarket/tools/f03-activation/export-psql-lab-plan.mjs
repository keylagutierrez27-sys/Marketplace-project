// Pure local-lab plan export, not an executor. Password never accepted or exported.
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {buildPsqlInstallationPlan} from './psql-installation.mjs';
let answer;
try{
 let input='';for await(const part of process.stdin){input+=part;if(input.length>8000)throw new Error();}
 const {caHash,clientHash,host,caFile}=JSON.parse(input);
 if(!['localhost','127.0.0.1'].includes(host)||!['ca.pem','other-ca.pem'].includes(caFile)||!/^[a-f0-9]{64}$/.test(caHash)||!/^[a-f0-9]{64}$/.test(clientHash))throw new Error();
 const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..');
 const candidateBytes=await readFile(path.join(root,'supabase/candidates/20261202000100_anonymous_data_api_prerequest_guard.sql'));
 const plan=buildPsqlInstallationPlan({profile:{target:'local-lab',projectRef:'',host,port:5432,database:'postgres',user:'postgres',tlsMode:'verify-full',caPath:`/lab/${caFile}`,caSha256:caHash},
  workspace:'/lab/work',client:{path:'/usr/lib/postgresql/17/bin/psql',sha256:clientHash,version:'17.12'},candidateBytes});
 answer={program:plan.program,args:plan.args,env:plan.env,inputBase64:plan.input.toString('base64'),inputSha256:createHash('sha256').update(plan.input).digest('hex'),transactionCount:plan.transactionCount};
}catch{answer={category:'local_plan_rejected'};process.exitCode=1;}
process.stdout.write(JSON.stringify(answer));
