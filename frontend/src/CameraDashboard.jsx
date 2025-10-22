import React, { useEffect, useState, useRef } from 'react';
import './CameraDashboard.css';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';

export default function CameraDashboard(){
  const [cameraId, setCameraId] = useState(null);
  const [cameraInfo, setCameraInfo] = useState(null);
  const [isRegistering, setIsRegistering] = useState(false);
  const [providers, setProviders] = useState([]);
  const sseRef = useRef(null);
  const [nameInput, setNameInput] = useState('Front Door');
  const [streamInput, setStreamInput] = useState('0');
  const [modeInput, setModeInput] = useState('opencv');
  const [fpsInput, setFpsInput] = useState(5);
  const [modelPathInput, setModelPathInput] = useState('');
  const [providerInput, setProviderInput] = useState('CPUExecutionProvider');
  const [events, setEvents] = useState([]);
  const [snapshot, setSnapshot] = useState('');
  const [bboxes, setBboxes] = useState([]);
  const [imgNatural, setImgNatural] = useState({w:0,h:0});
  const [imgDisplay, setImgDisplay] = useState({w:0,h:0});
  const pollingRef = useRef(null);
  const wsRef = useRef(null);
  const imgRef = useRef(null);

  useEffect(()=>{
    // Fetch model/runtime capabilities
    (async ()=>{
      try{
        const r = await fetch(`${API_URL}/api/models/capabilities`);
        if(r.ok){
          const data = await r.json();
          setProviders(data.providers || []);
          // if CUDA not available, prefer CPU
          if(!data.cuda_available && providerInput === 'CUDAExecutionProvider'){
            setProviderInput('CPUExecutionProvider');
          }
        }
      }catch(err){/* ignore */}
    })();

    return () => { stopPolling(); if(wsRef.current){ wsRef.current.close(); } if(sseRef.current){ sseRef.current.close(); } }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  },[]);

  // subscribe to SSE for model_ready updates
  useEffect(()=>{
    if(!cameraId) return;
    // close previous
    if(sseRef.current){ sseRef.current.close(); sseRef.current = null; }
    try{
      const es = new EventSource(`${API_URL}/api/cameras/${cameraId}/subscribe`);
      es.onmessage = (ev) => {
        try{
          const data = JSON.parse(ev.data);
          // update cameraInfo
          setCameraInfo(ci => ({...(ci||{}), model_ready: data.model_ready, model_path: data.model_path}));
          setEvents(e => [`[SSE] model_ready=${data.model_ready}`, ...e].slice(0,200));
        }catch(err){ console.warn('sse parse', err); }
      };
      es.onerror = (err) => {
        console.warn('SSE error', err);
      };
      sseRef.current = es;
    }catch(err){ console.warn('SSE init error', err); }
    return ()=>{ if(sseRef.current){ sseRef.current.close(); sseRef.current = null; } }
  },[cameraId]);

  async function register(){
    const body = {
      name: nameInput || 'Camera',
      stream_url: streamInput || '0',
      mode: modeInput || 'mock',
      fps: Number(fpsInput) || 5,
      model_path: modelPathInput || null,
      provider: providerInput || 'CPUExecutionProvider',
    };
    try{
      setIsRegistering(true);
      const r = await fetch(`${API_URL}/api/cameras`, {method:'POST', headers:{'content-type':'application/json'}, body: JSON.stringify(body)});
      if(r.ok){
        const data = await r.json();
        setCameraId(data.id || data.camera_id || null);
        setCameraInfo(data);
        setEvents(e => [`Registered camera ${data.id || ''}`, ...e].slice(0,200));
      }else{
        const txt = await r.text();
        setEvents(e => [`Register failed: ${r.status} ${txt}`, ...e].slice(0,200));
      }
    }catch(err){ console.warn(err); setEvents(e=>[`Register error: ${String(err)}`, ...e].slice(0,200)); }
    finally{ setIsRegistering(false); }
  }

  async function start(){
    if(!cameraId) return setEvents(e => ['No camera selected', ...e]);
    try{
      await fetch(`${API_URL}/api/cameras/${cameraId}/start`, {method:'POST'});
      setEvents(e => [`Started camera ${cameraId}`, ...e].slice(0,200));
      startPolling();
      openWS();
    }catch(err){ console.warn(err); setEvents(e=>[`Start error: ${String(err)}`, ...e].slice(0,200)); }
  }

  async function stop(){
    if(!cameraId) return setEvents(e => ['No camera selected', ...e]);
    try{
      await fetch(`${API_URL}/api/cameras/${cameraId}/stop`, {method:'POST'});
      setEvents(e => [`Stopped camera ${cameraId}`, ...e].slice(0,200));
      stopPolling();
      if(wsRef.current){ wsRef.current.close(); wsRef.current = null; }
    }catch(err){ console.warn(err); setEvents(e=>[`Stop error: ${String(err)}`, ...e].slice(0,200)); }
  }

  function startPolling(){
    stopPolling();
    if(!cameraId) return;
    pollingRef.current = setInterval(async ()=>{
      try{
        const r = await fetch(`${API_URL}/api/cameras/${cameraId}/snapshot`);
        if(!r.ok) return;
        const data = await r.json().catch(()=>null);
        if(data){
          if(data.snapshot) setSnapshot(data.snapshot);
          if(data.bboxes) setBboxes(data.bboxes);
          if(data.model_path || data.model_ready !== undefined) setCameraInfo(ci => ({...(ci||{}), model_path: data.model_path, model_ready: data.model_ready}));
        }
      }catch(err){ console.warn('poll err', err); }
    }, Math.max(500, Math.round(1000 / (Number(fpsInput) || 1))));
  }

  function stopPolling(){
    if(pollingRef.current){ clearInterval(pollingRef.current); pollingRef.current = null; }
  }

  function openWS(){
    if(!cameraId) return;
    try{
      if(wsRef.current){ wsRef.current.close(); wsRef.current = null; }
      const wsUrl = `${API_URL.replace(/^http/, 'ws')}/ws/${cameraId}`;
      const ws = new WebSocket(wsUrl);
      ws.onopen = () => setEvents(e => ['WS connected', ...e].slice(0,200));
      ws.onmessage = (ev) => {
        try{
          const data = JSON.parse(ev.data);
          if(data && data.data && data.data.bboxes){
            setBboxes(data.data.bboxes);
          }
          setEvents(e => [`WS msg: ${ev.data}`, ...e].slice(0,200));
        }catch(err){ console.warn('ws parse', err); }
      };
      ws.onerror = (e) => console.warn('ws error', e);
      ws.onclose = () => setEvents(e => ['WS closed', ...e].slice(0,200));
      wsRef.current = ws;
    }catch(err){ console.warn('openWS err', err); }
  }

  function onImgLoad(){
    const img = imgRef.current;
    if(!img) return;
    const nw = img.naturalWidth || 0;
    const nh = img.naturalHeight || 0;
    const dw = img.clientWidth || 0;
    const dh = img.clientHeight || 0;
    setImgNatural({w:nw,h:nh});
    setImgDisplay({w:dw,h:dh});
  }

  useEffect(()=>{
    function handleResize(){
      if(imgRef.current){
        const img = imgRef.current;
        setImgDisplay({w: img.clientWidth || 0, h: img.clientHeight || 0});
      }
    }
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  },[]);

  return (
    <div className="camera-dashboard-root">
      <div className="header-row">
        <h3>Camera Dashboard</h3>
        <div className="info-chips">
          <div className="info-chip">API: {API_URL}</div>
        </div>
      </div>

      <div className="controls-row">
        <input value={nameInput} onChange={e=>setNameInput(e.target.value)} placeholder="name" />
        <input value={streamInput} onChange={e=>setStreamInput(e.target.value)} placeholder="stream_url" />
        <select value={modeInput} onChange={e=>setModeInput(e.target.value)}>
          <option value="mock">mock</option>
          <option value="opencv">opencv</option>
        </select>
        <input value={fpsInput} onChange={e=>setFpsInput(e.target.value)} placeholder="fps" style={{width:80}} />
        <input value={modelPathInput} onChange={e=>setModelPathInput(e.target.value)} placeholder="/path/to/model.onnx or https://..." style={{width:320}} />
        <select value={providerInput} onChange={e=>setProviderInput(e.target.value)} title="ONNX provider" aria-label="onnx-provider-select">
          <option value="CPUExecutionProvider">CPU</option>
          <option value="CUDAExecutionProvider" disabled={!providers.includes('CUDAExecutionProvider')}>CUDA</option>
        </select>
        <button onClick={register} disabled={isRegistering} aria-busy={isRegistering}>{isRegistering ? 'Registering…' : 'Register'}</button>
        <button onClick={start} disabled={!cameraId} aria-disabled={!cameraId}>Start</button>
        <button onClick={stop} disabled={!cameraId} aria-disabled={!cameraId}>Stop</button>
      </div>

      {cameraInfo && (
        <div className="camera-info" role="region" aria-live="polite">
          <div style={{display:'flex',alignItems:'center',gap:12}}>
            <strong>Camera Info</strong>
            {cameraInfo.model_ready ? <span className="badge ready" aria-label="model-ready">Ready</span>
              : (cameraInfo.model_path ? <span className="badge pending" aria-label="model-pending">Pending</span>
                : <span className="badge missing" aria-label="model-missing">No Model</span>)}
          </div>
          <div>ID: {cameraInfo.id}</div>
          <div>Name: {cameraInfo.name}</div>
          <div>Mode: {cameraInfo.mode} | FPS: {cameraInfo.fps}</div>
          <div>Model: {cameraInfo.model_path || '—'}</div>
          {cameraInfo.model_verify_note && <div className="note">Note: {cameraInfo.model_verify_note}</div>}
        </div>
      )}

      <div className="main-grid">
        <div className="snapshot-card">
          <div className="snapshot-wrap">
            <img ref={imgRef} src={snapshot} alt="snapshot" onLoad={onImgLoad} style={{width:'100%', display: snapshot ? 'block' : 'none'}} />
            {bboxes && bboxes.length > 0 && imgDisplay.w > 0 && imgNatural.w > 0 && (
              <div className="overlay">
                {bboxes.map((box, i) => {
                  const bb = box.bbox || [0,0,0,0];
                  const nx = bb[0] || 0;
                  const ny = bb[1] || 0;
                  const nw = bb[2] || 0;
                  const nh = bb[3] || 0;
                  const scaleX = imgDisplay.w / imgNatural.w;
                  const scaleY = imgDisplay.h / imgNatural.h;
                  const left = Math.round(nx * scaleX);
                  const top = Math.round(ny * scaleY);
                  const width = Math.round(nw * scaleX);
                  const height = Math.round(nh * scaleY);
                  const style = {left:`${left}px`,top:`${top}px`,width:`${width}px`,height:`${height}px`};
                  return (
                    <div key={i} className="bbox" style={style}>
                      <div className="label">{box.label} {box.score? (Math.round(box.score*100)+'%') : ''}</div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        <div className="events-card" style={{width:420}}>
          <div className="events-inner" style={{background:'#fff',padding:12,borderRadius:8,maxHeight:600,overflow:'auto',fontFamily:'monospace',fontSize:13}}>
            {events.map((ev, i) => <div key={i} style={{padding:'6px 0',borderBottom:'1px solid #f3f4f6'}}>{String(ev)}</div>)}
          </div>
        </div>
      </div>
    </div>
  );
}
