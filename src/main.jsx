import {createRoot,hydrateRoot} from 'react-dom/client';
import {BrowserRouter} from 'react-router-dom';
import App from './App.jsx';
const root=document.getElementById('root');
const app=<BrowserRouter><App/></BrowserRouter>;
const path=location.pathname.replace(/\/$/,'')||'/';
if(root.dataset.route===path&&root.hasChildNodes())hydrateRoot(root,app);else createRoot(root).render(app);
