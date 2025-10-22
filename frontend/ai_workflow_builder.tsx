import React, { useState, useRef, useEffect } from 'react';
import { Play, Pause, Settings, Zap, DollarSign, Lock, Eye, Camera, FileText, Mail, Globe, Clock, Database, Code, MessageSquare, GitBranch, Save, Plus, Trash2, X } from 'lucide-react';

// AI Model configurations
const aiModels = {
  openai: {
    name: 'OpenAI',
    models: [
      { id: 'gpt-4', name: 'GPT-4', cost: 0.03, speed: 2, capabilities: ['text', 'vision', 'function'] },
      { id: 'gpt-4-turbo', name: 'GPT-4 Turbo', cost: 0.01, speed: 3, capabilities: ['text', 'vision', 'function'] },
      { id: 'gpt-3.5-turbo', name: 'GPT-3.5 Turbo', cost: 0.001, speed: 4, capabilities: ['text', 'function'] },
    ]
  },
  azure: {
    name: 'Azure OpenAI',
    models: [
      { id: 'azure-gpt-4', name: 'GPT-4', cost: 0.03, speed: 2, capabilities: ['text', 'vision', 'function'] },
      { id: 'azure-gpt-35', name: 'GPT-3.5', cost: 0.001, speed: 4, capabilities: ['text', 'function'] },
    ]
  },
  anthropic: {
    name: 'Anthropic',
    models: [
      { id: 'claude-3.5-sonnet', name: 'Claude 3.5 Sonnet', cost: 0.015, speed: 3, capabilities: ['text', 'vision', 'function'] },
      { id: 'claude-3-haiku', name: 'Claude 3 Haiku', cost: 0.0008, speed: 5, capabilities: ['text'] },
    ]
  },
  ollama: {
    name: 'Ollama (Local)',
    models: [
      { id: 'llama3:70b', name: 'Llama 3 70B', cost: 0, speed: 2, capabilities: ['text'], local: true },
      { id: 'llama3:8b', name: 'Llama 3 8B', cost: 0, speed: 4, capabilities: ['text'], local: true },
      { id: 'mistral', name: 'Mistral 7B', cost: 0, speed: 4, capabilities: ['text'], local: true },
      { id: 'llava', name: 'LLaVA', cost: 0, speed: 3, capabilities: ['vision'], local: true },
      { id: 'codellama', name: 'CodeLlama', cost: 0, speed: 3, capabilities: ['text', 'code'], local: true },
    ]
  },
  groq: {
    name: 'Groq',
    models: [
      { id: 'mixtral-8x7b', name: 'Mixtral 8x7B', cost: 0.0002, speed: 5, capabilities: ['text'] },
      { id: 'llama3-70b', name: 'Llama 3 70B', cost: 0.0005, speed: 5, capabilities: ['text'] },
    ]
  }
};

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';

// Type definitions
interface Workflow {
  id: number;
  name: string;
  description?: string;
  owner_id?: number;
  definition?: {
    nodes?: any[];
    connections?: any[];
  };
  // backend may also store nodes/connections at top-level
  nodes?: any[];
  connections?: any[];
}

// nodeTypes definition (add type annotation)
const nodeTypes: Record<string, {
  label: string;
  icon: any;
  color: string;
  nodes: Array<{ type: string; label: string; icon: any }>;
}> = {
  ai: {
    label: 'AI Model',
    icon: Zap,
    color: 'bg-blue-100',
    nodes: [
      { type: 'openai', label: 'OpenAI', icon: MessageSquare },
      { type: 'azure', label: 'Azure OpenAI', icon: MessageSquare },
      { type: 'anthropic', label: 'Anthropic', icon: MessageSquare },
      { type: 'ollama', label: 'Ollama (Local)', icon: MessageSquare },
      { type: 'groq', label: 'Groq', icon: MessageSquare },
    ]
  },
  monitor: {
    label: 'Document/Website Monitor',
    icon: Eye,
    color: 'bg-green-100',
    nodes: [
      { type: 'document', label: 'Document Monitor', icon: FileText },
      { type: 'website', label: 'Website Monitor', icon: Globe },
    ]
  },
  camera: {
    label: 'Camera Feed',
    icon: Camera,
    color: 'bg-yellow-100',
    nodes: [
      { type: 'camera', label: 'Camera Feed', icon: Camera },
    ]
  },
  email: {
    label: 'Email',
    icon: Mail,
    color: 'bg-pink-100',
    nodes: [
      { type: 'email', label: 'Email', icon: Mail },
    ]
  },
  scraper: {
    label: 'Web Scraper',
    icon: Globe,
    color: 'bg-purple-100',
    nodes: [
      { type: 'scraper', label: 'Web Scraper', icon: Globe },
    ]
  },
  router: {
    label: 'Conditional Router',
    icon: GitBranch,
    color: 'bg-gray-100',
    nodes: [
      { type: 'router', label: 'Conditional Router', icon: GitBranch },
    ]
  },
  misc: {
    label: 'Miscellaneous',
    icon: Settings,
    color: 'bg-gray-200',
    nodes: [
      { type: 'delay', label: 'Delay', icon: Clock },
      { type: 'database', label: 'Database', icon: Database },
      { type: 'code', label: 'Code', icon: Code },
    ]
  }
};

const AIWorkflowBuilder = () => {
  const [nodes, setNodes] = useState<any[]>([]);
  const [selectedNodeId, setSelectedNodeId] = useState(null);
  const [isExecuting, setIsExecuting] = useState(false);
  const [executionLog, setExecutionLog] = useState<string[]>([]);
  const [executingNodeId, setExecutingNodeId] = useState(null);
  const [connectingFrom, setConnectingFrom] = useState(null);
  const [connections, setConnections] = useState<any[]>([]);
  const [workflows, setWorkflows] = useState<Workflow[]>([]);
  const [wsConnected, setWsConnected] = useState(false);
  const ws = useRef<WebSocket | null>(null);

  const selectedNode = nodes.find(n => n.id === selectedNodeId);

  // Fetch workflows from backend on mount
  useEffect(() => {
    fetch(`${API_URL}/api/workflows`)
      .then(res => res.json())
      .then(data => {
        // backend returns { workflows: [...] } or an array in some cases
        setWorkflows(Array.isArray(data) ? data : (data.workflows || []));
      })
      .catch(() => setWorkflows([]));
  }, []);

  // WebSocket connection for real-time execution updates with reconnect/backoff
  useEffect(() => {
    let mounted = true;
    let retryCount = 0;
    let socket: WebSocket | null = null;
    const socketInitTimeRef = { current: 0 } as { current: number };

    const connect = () => {
      if (!mounted) return;
      // avoid creating a new socket if one is already opening/open
      if (ws.current && (ws.current.readyState === WebSocket.OPEN || ws.current.readyState === WebSocket.CONNECTING)) return;
      try {
        const base = API_URL.replace(/^http/, 'ws');
        const wsUrl = `${base}/ws/client-${Date.now()}`;
        socket = new WebSocket(wsUrl);
        socketInitTimeRef.current = Date.now();

        socket.onopen = () => {
          retryCount = 0;
          setWsConnected(true);
          setExecutionLog(l => [...l, '🔌 Connected to backend WebSocket']);
        };

        socket.onmessage = (ev) => {
          try {
            const data = JSON.parse(ev.data);
            if (data.type === 'node_start') {
              setExecutingNodeId(data.node_id);
              setExecutionLog(log => [...log, `⚡ ${data.label || data.node_id}`]);
            } else if (data.type === 'node_complete') {
              setNodes(nodes => nodes.map(n => n.id === data.node_id ? { ...n, output: data.result?.output, chainOfThought: data.result?.chain_of_thought } : n));
              setExecutionLog(log => [...log, `✅ ${data.node_id}`]);
            } else if (data.type === 'execution_complete') {
              setExecutingNodeId(null);
              setIsExecuting(false);
              setExecutionLog(log => [...log, '🎉 Execution complete']);
            } else if (data.type === 'log') {
              setExecutionLog(log => [...log, data.message]);
            }
          } catch (err) {
            console.warn('Failed to parse WS message', err);
          }
        };

        socket.onerror = (e) => {
          // suppress transient errors that happen when React StrictMode mounts/unmounts quickly
          const age = Date.now() - socketInitTimeRef.current;
          if (age < 500) {
            // ignore the noisy error during quick teardown
          } else {
            console.warn('WebSocket error', e);
          }
          setWsConnected(false);
        };

        socket.onclose = (ev) => {
          setWsConnected(false);
          if (!mounted) return;
          retryCount += 1;
          const age = Date.now() - socketInitTimeRef.current;
          // If closed very quickly after creation, treat as a transient strict-mode teardown and retry faster
          const baseDelay = age < 500 ? 500 : Math.min(30000, 1000 * Math.pow(2, retryCount));
          if (retryCount <= 6) {
            setExecutionLog(prev => [...prev, `WebSocket closed. Reconnecting in ${Math.round(baseDelay/1000)}s... (attempt ${retryCount})`]);
            setTimeout(() => {
              if (mounted) connect();
            }, baseDelay);
          } else {
            setExecutionLog(prev => [...prev, 'WebSocket disconnected (no more retries)']);
          }
        };

        ws.current = socket;
      } catch (err) {
        console.warn('WebSocket init failed', err);
        setExecutionLog(prev => [...prev, 'WebSocket initialization error']);
      }
    };

    connect();

    return () => {
      mounted = false;
      try { socket?.close(); } catch (e) {}
    };
  }, []);


  // Validation helper
  const validateNodes = () => {
    const errors: string[] = [];
    nodes.forEach(node => {
      switch (node.type) {
        case 'openai':
        case 'azure':
        case 'anthropic':
        case 'ollama':
        case 'groq':
          if (!node.model) errors.push(`${node.label}: Model is required.`);
          if (!node.prompt) errors.push(`${node.label}: Prompt is required.`);
          break;
        case 'document':
          if (!node.source) errors.push(`${node.label}: Source is required.`);
          break;
        case 'website':
          if (!node.url) errors.push(`${node.label}: URL is required.`);
          break;
        case 'camera':
          if (!node.camera_id) errors.push(`${node.label}: Camera ID is required.`);
          break;
        case 'email':
          if (!node.to) errors.push(`${node.label}: To is required.`);
          if (!node.subject) errors.push(`${node.label}: Subject is required.`);
          break;
        case 'scraper':
          if (!node.url) errors.push(`${node.label}: URL is required.`);
          break;
        case 'router':
          if (!node.condition) errors.push(`${node.label}: Condition is required.`);
          break;
        case 'delay':
          if (!node.seconds) errors.push(`${node.label}: Seconds is required.`);
          break;
        case 'database':
          if (!node.table) errors.push(`${node.label}: Table is required.`);
          break;
        case 'code':
          if (!node.code) errors.push(`${node.label}: Code is required.`);
          break;
        default:
          break;
      }
    });
    return errors;
  };

  // Save workflow to backend
  const saveWorkflow = async () => {
    const errors = validateNodes();
    if (errors.length > 0) {
      setExecutionLog(errors);
      return;
    }
    const wf = {
      name: 'My Workflow',
      description: 'Created from UI',
      owner_id: 1,
      definition: { nodes, connections }
    };
    try {
      // Create workflow using backend API
      await fetch(`${API_URL}/api/workflows`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: wf.name, nodes, connections })
      });
      // Refetch workflows
      const res = await fetch(`${API_URL}/api/workflows`);
      const list = await res.json();
      setWorkflows(Array.isArray(list) ? list : (list.workflows || []));
    } catch (err) {
      console.warn('Save workflow failed', err);
      setExecutionLog(prev => [...prev, 'Failed to save workflow to backend (offline?)']);
    }

    // Also offer a local download copy (client-side backup)
    try {
      const data = JSON.stringify(wf, null, 2);
      const blob = new Blob([data], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${(wf.name || 'workflow').replace(/\s+/g, '_')}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (err) {
      console.warn('Download failed', err);
    }
  };


  // Call backend to execute workflow
  const executeWorkflow = async () => {
    const errors = validateNodes();
    if (errors.length > 0) {
      setExecutionLog(errors);
      return;
    }
    setIsExecuting(true);
    setExecutionLog([]);
    // Prefer WebSocket execution when available for real-time updates
    if (ws.current && wsConnected) {
      try {
        setExecutionLog(['Starting execution via WebSocket...']);
        ws.current.send(JSON.stringify({ command: 'execute', workflow: { name: 'Inline Execution', nodes, connections } }));
        return;
      } catch (err) {
        console.warn('WS execute failed, falling back to HTTP', err);
      }
    }

    setExecutionLog(["Starting execution via backend (synchronous call)..."]);
    try {
      const res = await fetch(`${API_URL}/api/workflows/execute`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ workflow: { name: 'Inline Execution', nodes, connections } })
      });
      const data = await res.json();
      if (data.result) {
        // Display basic result logs
        setExecutionLog(prev => [...prev, ...(data.result.logs || ['Execution complete'])]);
      } else {
        setExecutionLog(prev => [...prev, 'Execution started (no immediate result)']);
      }
      setIsExecuting(false);
    } catch (err) {
      console.warn('Execute request failed', err);
      setExecutionLog(prev => [...prev, 'Execution request failed']);
      setIsExecuting(false);
    }
  };

  // Make sure addNode is defined before sidebar rendering and not shadowed or misplaced.
  const addNode = (type: string, category: string) => {
    // Generate a unique node ID
    const id = `${type}-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
    // Default config for each node type
    let config: any = { id, type, category, label: nodeTypes[category].nodes.find(n => n.type === type)?.label || type, position: { x: 150 + Math.random() * 200, y: 150 + Math.random() * 200 } };
    switch (type) {
      case 'openai':
      case 'azure':
      case 'anthropic':
      case 'ollama':
      case 'groq':
        config = { ...config, provider: type, model: '', prompt: '' };
        break;
      case 'document':
        config = { ...config, source: '', monitorType: 'file' };
        break;
      case 'website':
        config = { ...config, url: '', monitorType: 'web' };
        break;
      case 'camera':
        config = { ...config, camera_id: '', analysisType: 'object-detection' };
        break;
      case 'email':
        config = { ...config, to: '', subject: '', body: '' };
        break;
      case 'scraper':
        config = { ...config, url: '', selector: '' };
        break;
      case 'router':
        config = { ...config, condition: '' };
        break;
      case 'delay':
        config = { ...config, seconds: 1 };
        break;
      case 'database':
        config = { ...config, action: 'read', table: '' };
        break;
      case 'code':
        config = { ...config, code: '' };
        break;
      default:
        break;
    }
    setNodes([...nodes, config]);
  };

  // Node component (draggable) - placed inside the same file for simplicity
  function NodeComponent({ node, isSelected, isExecuting, onSelect, onDelete, onConnect, onMove }: any) {
    const ref = useRef<HTMLDivElement | null>(null);
    const dragging = useRef(false);
    const start = useRef({ x: 0, y: 0 });

    useEffect(() => {
      const el = ref.current;
      return () => { /* cleanup if needed */ };
    }, []);

    function handleMouseDown(e: React.MouseEvent) {
      e.stopPropagation();
      onSelect(node.id);
      dragging.current = true;
      start.current = { x: e.clientX - (node.position?.x || 0), y: e.clientY - (node.position?.y || 0) };

      function handleMove(ev: MouseEvent) {
        if (!dragging.current) return;
        const nx = ev.clientX - start.current.x;
        const ny = ev.clientY - start.current.y;
        onMove(node.id, { x: Math.round(nx), y: Math.round(ny) });
      }

      function handleUp() {
        dragging.current = false;
        window.removeEventListener('mousemove', handleMove);
        window.removeEventListener('mouseup', handleUp);
      }

      window.addEventListener('mousemove', handleMove);
      window.addEventListener('mouseup', handleUp);
    }

    return (
      <div
        ref={ref}
        onMouseDown={handleMouseDown}
        className={`absolute cursor-move select-none ${isSelected ? 'ring-2 ring-blue-500' : ''}`}
        style={{ left: `${node.position.x}px`, top: `${node.position.y}px`, minWidth: 200, zIndex: isSelected ? 20 : 10 }}
      >
        <div className={`bg-white border rounded shadow ${isExecuting ? 'border-blue-400' : 'border-gray-200'}`}>
          <div className={`px-3 py-2 ${node.color || 'bg-gray-200'} text-sm font-semibold flex justify-between items-center`}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span>{node.icon ? typeof node.icon === 'function' ? React.createElement(node.icon, { size: 14 }) : node.icon : '⚡'}</span>
              <span>{node.label}</span>
            </div>
            <div>
              <button onClick={(e) => { e.stopPropagation(); onDelete(node.id); }} className="px-2">✕</button>
            </div>
          </div>
          <div className="p-3 text-xs">
            {node.output ? <div className="text-green-700">{String(node.output).slice(0, 120)}</div> : <div className="text-gray-500">{node.type}</div>}
          </div>
          <div className="p-2 border-t bg-gray-50 text-xs flex justify-between">
            <button onClick={(e) => { e.stopPropagation(); onConnect(node.id); }} className="text-blue-600">Connect</button>
            <button onClick={(e) => { e.stopPropagation(); onSelect(node.id); }} className="text-gray-600">Configure</button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-screen">
      {/* Left Sidebar - Node Palette */}
      <div className="w-64 bg-white border-r overflow-y-auto">
        <div className="p-4">
          <h2 className="font-semibold mb-3 text-gray-700">Node Palette</h2>

          {Object.entries(nodeTypes).map(([category, config]) => (
            <div key={category} className="mb-4">
              <div className="flex items-center gap-2 mb-2">
                <config.icon size={16} className="text-gray-600" />
                <h3 className="font-medium text-sm text-gray-700">{config.label}</h3>
              </div>

              <div className="space-y-1">
                {config.nodes.map((node) => (
                  <button
                    key={node.type}
                    onClick={() => addNode(node.type, category)}
                    className="w-full flex items-center gap-2 px-3 py-2 text-sm rounded hover:bg-gray-100 transition-colors text-left"
                  >
                    <node.icon size={14} />
                    <span>{node.label}</span>
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>

        {/* Saved Workflows List */}
        <div className="px-4 pb-4">
          <h2 className="font-semibold mb-2 text-gray-700">Saved Workflows</h2>
          <div className="space-y-1">
            {workflows.length === 0 && (
              <div className="text-xs text-gray-400">No workflows saved.</div>
            )}
            {workflows.map((wf) => (
              <button
                key={wf.id}
                onClick={() => {
                  // Backend may store nodes at top-level or under definition
                  const rawNodes = wf.definition?.nodes || wf.nodes || [];
                  const connsData = wf.definition?.connections || wf.connections || [];
                  // Ensure each node has a position for the canvas
                  const nodesData = rawNodes.map((n: any, idx: number) => ({
                    ...n,
                    position: n.position || { x: 120 + (idx * 20) % 300, y: 120 + Math.floor(idx / 5) * 80 }
                  }));
                  setNodes(nodesData);
                  setConnections(connsData);
                }}
                className="w-full text-left px-3 py-2 rounded hover:bg-blue-50 text-sm border border-gray-100 mb-1"
              >
                {wf.name}
              </button>
            ))}
          </div>
        </div>
      </div>


      {/* Center canvas */}
  <div className="flex-1 relative bg-gradient-to-br from-gray-50 to-gray-100 overflow-hidden" onMouseDown={() => { setSelectedNodeId(null); setConnectingFrom(null); }}>
        {/* SVG connections */}
  <svg className="absolute inset-0 w-full h-full pointer-events-none">
          {connections.map((c, idx) => {
            const from = nodes.find(n => n.id === c.from);
            const to = nodes.find(n => n.id === c.to);
            if (!from || !to) return null;
            const x1 = from.position.x + 160; // approximate right anchor
            const y1 = from.position.y + 32;
            const x2 = to.position.x + 16; // approximate left anchor
            const y2 = to.position.y + 32;
            return <path key={idx} d={`M ${x1} ${y1} C ${x1+80} ${y1} ${x2-80} ${y2} ${x2} ${y2}`} stroke="#93c5fd" strokeWidth={2} fill="none" />;
          })}
        </svg>

        {/* Nodes */}
        {nodes.map(n => (
          <NodeComponent
            key={n.id}
            node={n}
            isSelected={n.id === selectedNodeId}
            isExecuting={n.id === executingNodeId}
            onSelect={(id: any) => setSelectedNodeId(id)}
            onDelete={(id: any) => { setNodes(prev => prev.filter(x => x.id !== id)); setConnections(prev => prev.filter(c => c.from !== id && c.to !== id)); }}
            onConnect={(id: any) => {
              setConnectingFrom(prev => {
                if (!prev) return id;
                if (prev === id) return null;
                // create connection from prev -> id
                setConnections(conns => [...conns, { from: prev, to: id }]);
                return null;
              });
            }}
            onMove={(id: any, pos: any) => { setNodes(prev => prev.map(x => x.id === id ? { ...x, position: pos } : x)); }}
          />
        ))}
        {/* Execution log overlay */}
        {executionLog.length > 0 && (
          <div className="absolute bottom-4 left-4 bg-white rounded-xl shadow p-3 max-w-sm border">
            <div className="flex items-center justify-between mb-2">
              <strong className="text-sm">Execution Log</strong>
              <button onClick={() => setExecutionLog([])} className="text-xs">✕</button>
            </div>
            <div className="text-xs max-h-48 overflow-y-auto font-mono">
              {executionLog.map((l, i) => <div key={i} className="mb-1">{l}</div>)}
            </div>
          </div>
        )}
      </div>

      {/* Right Sidebar - Node Configuration Panel */}
      <div className="w-80 bg-gray-50 border-l p-4 overflow-y-auto">
        <h2 className="font-semibold mb-3 text-gray-700">Node Configuration</h2>
        {selectedNode ? (
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Label</label>
              <input
                type="text"
                className="w-full border px-2 py-1 rounded"
                value={selectedNode.label}
                onChange={e => {
                  setNodes(nodes.map(n => n.id === selectedNode.id ? { ...n, label: e.target.value } : n));
                }}
              />
            </div>
            {/* Render config fields based on node type */}
            {(() => {
              switch (selectedNode.type) {
                case 'openai':
                case 'azure':
                case 'anthropic':
                case 'ollama':
                case 'groq':
                  return <>
                    <div>
                      <label className="block text-xs font-medium text-gray-600 mb-1">Model</label>
                      <input type="text" className="w-full border px-2 py-1 rounded" value={selectedNode.model}
                        onChange={e => setNodes(nodes.map(n => n.id === selectedNode.id ? { ...n, model: e.target.value } : n))} />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-gray-600 mb-1">Prompt</label>
                      <textarea className="w-full border px-2 py-1 rounded" value={selectedNode.prompt}
                        onChange={e => setNodes(nodes.map(n => n.id === selectedNode.id ? { ...n, prompt: e.target.value } : n))} />
                    </div>
                  </>;
                case 'document':
                  return <>
                    <div>
                      <label className="block text-xs font-medium text-gray-600 mb-1">Source</label>
                      <input type="text" className="w-full border px-2 py-1 rounded" value={selectedNode.source}
                        onChange={e => setNodes(nodes.map(n => n.id === selectedNode.id ? { ...n, source: e.target.value } : n))} />
                    </div>
                  </>;
                case 'website':
                  return <>
                    <div>
                      <label className="block text-xs font-medium text-gray-600 mb-1">URL</label>
                      <input type="text" className="w-full border px-2 py-1 rounded" value={selectedNode.url}
                        onChange={e => setNodes(nodes.map(n => n.id === selectedNode.id ? { ...n, url: e.target.value } : n))} />
                    </div>
                  </>;
                case 'camera':
                  return <>
                    <div>
                      <label className="block text-xs font-medium text-gray-600 mb-1">Camera ID</label>
                      <input type="text" className="w-full border px-2 py-1 rounded" value={selectedNode.camera_id}
                        onChange={e => setNodes(nodes.map(n => n.id === selectedNode.id ? { ...n, camera_id: e.target.value } : n))} />
                    </div>
                  </>;
                case 'email':
                  return <>
                    <div>
                      <label className="block text-xs font-medium text-gray-600 mb-1">To</label>
                      <input type="email" className="w-full border px-2 py-1 rounded" value={selectedNode.to}
                        onChange={e => setNodes(nodes.map(n => n.id === selectedNode.id ? { ...n, to: e.target.value } : n))} />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-gray-600 mb-1">Subject</label>
                      <input type="text" className="w-full border px-2 py-1 rounded" value={selectedNode.subject}
                        onChange={e => setNodes(nodes.map(n => n.id === selectedNode.id ? { ...n, subject: e.target.value } : n))} />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-gray-600 mb-1">Body</label>
                      <textarea className="w-full border px-2 py-1 rounded" value={selectedNode.body}
                        onChange={e => setNodes(nodes.map(n => n.id === selectedNode.id ? { ...n, body: e.target.value } : n))} />
                    </div>
                  </>;
                case 'scraper':
                  return <>
                    <div>
                      <label className="block text-xs font-medium text-gray-600 mb-1">URL</label>
                      <input type="text" className="w-full border px-2 py-1 rounded" value={selectedNode.url}
                        onChange={e => setNodes(nodes.map(n => n.id === selectedNode.id ? { ...n, url: e.target.value } : n))} />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-gray-600 mb-1">Selector</label>
                      <input type="text" className="w-full border px-2 py-1 rounded" value={selectedNode.selector}
                        onChange={e => setNodes(nodes.map(n => n.id === selectedNode.id ? { ...n, selector: e.target.value } : n))} />
                    </div>
                  </>;
                case 'router':
                  return <>
                    <div>
                      <label className="block text-xs font-medium text-gray-600 mb-1">Condition</label>
                      <input type="text" className="w-full border px-2 py-1 rounded" value={selectedNode.condition}
                        onChange={e => setNodes(nodes.map(n => n.id === selectedNode.id ? { ...n, condition: e.target.value } : n))} />
                    </div>
                  </>;
                case 'delay':
                  return <>
                    <div>
                      <label className="block text-xs font-medium text-gray-600 mb-1">Seconds</label>
                      <input type="number" className="w-full border px-2 py-1 rounded" value={selectedNode.seconds}
                        onChange={e => setNodes(nodes.map(n => n.id === selectedNode.id ? { ...n, seconds: Number(e.target.value) } : n))} />
                    </div>
                  </>;
                case 'database':
                  return <>
                    <div>
                      <label className="block text-xs font-medium text-gray-600 mb-1">Action</label>
                      <select className="w-full border px-2 py-1 rounded" value={selectedNode.action}
                        onChange={e => setNodes(nodes.map(n => n.id === selectedNode.id ? { ...n, action: e.target.value } : n))}>
                        <option value="read">Read</option>
                        <option value="write">Write</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-gray-600 mb-1">Table</label>
                      <input type="text" className="w-full border px-2 py-1 rounded" value={selectedNode.table}
                        onChange={e => setNodes(nodes.map(n => n.id === selectedNode.id ? { ...n, table: e.target.value } : n))} />
                    </div>
                  </>;
                case 'code':
                  return <>
                    <div>
                      <label className="block text-xs font-medium text-gray-600 mb-1">Code</label>
                      <textarea className="w-full border px-2 py-1 rounded" value={selectedNode.code}
                        onChange={e => setNodes(nodes.map(n => n.id === selectedNode.id ? { ...n, code: e.target.value } : n))} />
                    </div>
                  </>;
                default:
                  return <div className="text-xs text-gray-400">No configuration available for this node type.</div>;
              }
            })()}
          </div>
        ) : (
          <div className="text-xs text-gray-400">Select a node to configure its properties.</div>
        )}
      </div>

    </div>
  );
};

export default AIWorkflowBuilder;
