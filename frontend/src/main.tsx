import React from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { App } from './App';
import './styles/styles.css';

const node = document.getElementById('root');
if(!node) throw new Error('Missing React root element.');
createRoot(node).render(<React.StrictMode><BrowserRouter><App /></BrowserRouter></React.StrictMode>);
