export function ClassificationBadge({value}:{value:string}){
 const labels:Record<string,string>={NEW_SOLUTION:'New solution',MODIFIED_SOLUTION:'Modified',HIGHLY_SIMILAR:'Highly similar',EXACT_DUPLICATE:'Exact duplicate',UNAVAILABLE:'Unclassified'};
 const colors:Record<string,string>={NEW_SOLUTION:'bg-emerald-500/10 text-emerald-300',MODIFIED_SOLUTION:'bg-blue-500/10 text-blue-300',HIGHLY_SIMILAR:'bg-orange-500/10 text-orange-300',EXACT_DUPLICATE:'bg-rose-500/10 text-rose-300',UNAVAILABLE:'bg-slate-500/15 text-slate-300'};
 return <span className={'inline-flex rounded-full px-2.5 py-1 text-[11px] font-medium whitespace-nowrap '+(colors[value]||colors.UNAVAILABLE)}>{labels[value]||value}</span>;
}
export function formatSubmissionDate(x:{submittedAt:string;timestampSource?:string}){
 const date=new Date(x.submittedAt).toISOString().slice(0,16).replace('T',' ');
 return x.timestampSource==='leetcode'?date:x.timestampSource==='observed'?date+' (observed)':date+' (capture only)';
}
