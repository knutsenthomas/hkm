// Canonical plan route shared by the Bible tool and the ordinary plan page.
const PATHS = {no:'/leseplan-detaljer',en:'/en/reading-plan-details',es:'/es/detalles-plan-lectura'};
export function planDetailUrl(origin,lang,id,day=null,embedded=false) {
 const url = new URL(PATHS[String(lang || 'no').slice(0,2)] || PATHS.no, origin);
 url.searchParams.set('id',String(id));
 if(embedded) url.searchParams.set('embed','bible');
 const n=Number(day);if(Number.isInteger(n)&&n>0)url.hash='dag-'+n;
 return url;
}
export function canonicalPlanLocation(location) {
 const url = new URL(location.href);
 url.searchParams.delete('embed');
 return url;
}
export function isBiblePlanEmbed(win) {
 try{return win.self!==win.top&&win.parent.location.origin===win.location.origin&&new URLSearchParams(win.location.search).get('embed')==='bible';}catch{return false;}
}
