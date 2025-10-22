import React from 'react';
import { BrowserRouter, Routes, Route, Link } from 'react-router-dom';
import AIWorkflowBuilder from '../ai_workflow_builder';
import CameraDashboard from './CameraDashboard';

function App() {
  return (
    <BrowserRouter>
      <div style={{display:'flex',gap:12,alignItems:'center',padding:12,background:'#fff',borderBottom:'1px solid #eee'}}>
        <Link to="/" style={{marginRight:12}}>Builder</Link>
        <Link to="/camera">Camera Dashboard</Link>
      </div>
      <Routes>
        <Route path="/" element={<AIWorkflowBuilder />} />
        <Route path="/camera" element={<CameraDashboard />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
