import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router';
import '@fontsource-variable/manrope';
import '@fontsource/cormorant-garamond/400.css';
import '@fontsource/ibm-plex-mono/400.css';
import './styles/index.css';
import App from './App.jsx';

if (import.meta.env.DEV) import('./dev.js');
createRoot(document.getElementById('root')).render(<BrowserRouter><App /></BrowserRouter>);
