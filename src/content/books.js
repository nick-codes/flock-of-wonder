export const books=[
{slug:'the-curiosity-of-participation',title:'The Curiosity of Participation',description:'An exploration of wonder, relationship, and the ways we participate in the world.',status:'forthcoming',edition:null,excerpts:[]},
{slug:'companion-guide',title:'Companion guide',description:'A forthcoming companion exploring how curiosity may become practice.',status:'forthcoming',edition:null,excerpts:[]}
];
export function validateBooks(items){
const seen=new Set();
for(const b of items){
if(!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(b.slug)||seen.has(b.slug))throw Error('Invalid or duplicate slug');seen.add(b.slug);
if(!b.title?.trim()||!b.description?.trim()||!['forthcoming','published'].includes(b.status)||!Array.isArray(b.excerpts))throw Error('Invalid metadata');
if(b.status==='published'&&!b.edition)throw Error('Edition required');
for(const e of b.excerpts)if(e.approved!==true||!e.title||typeof e.markdown!=='string'||!e.sourceVersion)throw Error('Unapproved or incomplete excerpt');
}
return items;
}
validateBooks(books);
