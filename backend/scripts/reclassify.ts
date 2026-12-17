import mongoose from 'mongoose';
import { env } from '../src/config/env';
import { Submission } from '../src/models/Submission';
import { AIReport } from '../src/models/AIReport';
import { AIInsight } from '../src/models/AIInsight';
import { normalizeCode, normalizeLanguage, hashNormalizedCode } from '../src/utils/codeNormalizer';
import { compareNormalized } from '../src/services/similarityService';
async function main(){
 if(!process.argv.includes('--apply')){console.log('Dry guard: back up MongoDB, stop writes, then run with --apply to reclassify all stored submissions and invalidate old AI caches.');return;}
 await mongoose.connect(env.mongodbUri);
 const past=new Map<string,{id:mongoose.Types.ObjectId;code:string}[]>();let count=0;
 for await(const s of Submission.find().sort({submittedAt:1,_id:1}).cursor()){
  if(!s.timestampSource)s.timestampSource='captured'; // old timestamps had no provenance
  if(!s.sourceCode?.trim()){s.classification='UNAVAILABLE';s.codeAvailable=false;s.similarityScore=0;s.codeHash=undefined;s.normalizedCode=undefined;s.referenceSubmissionId=undefined;}
  else{
   const key=[s.userId,s.questionSlug,normalizeLanguage(s.language)].join('|'),history=past.get(key)||[],code=normalizeCode(s.sourceCode,s.language);let best=0,ref:mongoose.Types.ObjectId|undefined;
   const exact=history.find(x=>x.code===code);
   if(exact){best=100;ref=exact.id;}else for(const prev of history.slice(-50)){const score=compareNormalized(code,prev.code);if(score>best){best=score;ref=prev.id;}}
   s.codeAvailable=true;s.normalizedCode=code;s.codeHash=hashNormalizedCode(code);s.similarityScore=best;s.referenceSubmissionId=ref;s.classification=best===100?'EXACT_DUPLICATE':best>=85?'HIGHLY_SIMILAR':best>=55?'MODIFIED_SOLUTION':'NEW_SOLUTION';
   history.push({id:s._id as mongoose.Types.ObjectId,code});past.set(key,history);
  }
  await s.save();count++;
 }
 await Promise.all([AIInsight.deleteMany({}),AIReport.deleteMany({})]);console.log('Reclassified',count,'submissions; old AI caches invalidated.');
}
main().catch(e=>{console.error(e);process.exitCode=1;}).finally(()=>mongoose.disconnect());
