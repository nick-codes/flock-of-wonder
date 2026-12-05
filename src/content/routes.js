import {pages} from './site.js';import {books} from './books.js';
export const routes=[...Object.entries(pages).map(([path,m])=>({path,...m})),...books.map(b=>({path:'/books/'+b.slug,title:b.title,description:b.description}))];
