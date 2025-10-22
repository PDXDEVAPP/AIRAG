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

// Node type definitions
const nodeTypes = {
  trigger: {
    label: 'Triggers',
    icon: Clock,
    color: 'bg-blue-500',
    nodes: [
      { type: 'schedule', label: 'Schedule', icon: Clock },
      { type: 'webhook', label: 'Webhook', icon: Globe },
      { type: 'file_upload', label: 'File Upload', icon: FileText },
    ]
  },
  input: {
    label: 'Inputs',
    icon: FileText,
    color: 'bg-green-500',
    nodes: [
      { type: 'camera', label: 'Camera Feed', icon: Camera },
      { type: 'document', label: 'Document', icon: FileText },
      { type: 'web_scrape', label: 'Web Scraper', icon: Globe },
    ]
  },
  ai: {
    label: 'AI Models',
    icon: Zap,
    color: 'bg-purple-500',
    nodes: [
      { type: 'llm', label: 'LLM Call', icon: MessageSquare },
      { type: 'vision', label: 'Vision Analysis', icon: Eye },
      { type: 'embedding', label: 'Embeddings', icon: Database },
    ]
  },
  action: {
    label: 'Actions',
    icon: Mail,
    color: 'bg-orange-500',
    nodes: [
      { type: 'email', label: 'Send Email', icon: Mail },
      { type: 'save', label: 'Save Data', icon: Save },
      { type: 'api_call', label: 'API Call', icon: Globe },
    ]
  },
  control: {
    label: 'Control',
    icon: GitBranch,
    color: 'bg-yellow-500',
    nodes: [
      { type: 'condition', label: 'Condition', icon: GitBranch },
      { type: 'agent_router', label: 'Agent Router', icon: Zap },
      { type: 'code', label: 'Code', icon: Code },
    ]
  }
};

// Canvas Node Component
const CanvasNode = ({ node, onSelect, onDelete, isSelected, onConnect, isExecuting }) => {
  const Icon = node.icon;
  const [isDragging, setIsDragging] = useState(false);
  const [position, setPosition] = useState(node.position);
  const dragStart = useRef({ x: 0, y: 0 });

  const handleMouseDown = (e) => {
    if (e.target.closest('.node-content')) {
      setIsDragging(true);
      dragStart.current = {
        x: e.clientX - position.x,
        y: e.clientY - position.y
      };
      onSelect(node.id);
    }
  };

  const handleMouseMove = (e) => {
    if (isDragging) {
      setPosition({
        x: e.clientX - dragStart.current.x,
        y: e.clientY - dragStart.current.y
      });
      node.position = {
        x: e.clientX - dragStart.current.x,
        y: e.clientY - dragStart.current.y
      };
    }
  };

  const handleMouseUp = () => {
    setIsDragging(false);
  };

  useEffect(() => {
    if (isDragging) {
      window.addEventListener('mousemove', handleMouseMove);
      window.addEventListener('mouseup', handleMouseUp);
      return () => {
        window.removeEventListener('mousemove', handleMouseMove);
        window.removeEventListener('mouseup', handleMouseUp);
      };
    }
  }, [isDragging]);

  return (
    <div
      className={`absolute node-content cursor-move ${isSelected ? 'ring-2 ring-blue-500' : ''}`}
      style={{
        left: `${position.x}px`,
        top: `${position.y}px`,
        minWidth: '220px'
      }}
      onMouseDown={handleMouseDown}
    >
      <div className={`bg-white border-2 rounded-lg shadow-lg ${isExecuting ? 'border-blue-500 animate-pulse' : 'border-gray-300'}`}>
        <div className={`${node.color || 'bg-gray-500'} text-white px-3 py-2 rounded-t-lg flex items-center justify-between`}>
          <div className="flex items-center gap-2">
            {Icon && <Icon size={16} />}
            <span className="font-semibold text-sm">{node.label}</span>
          </div>
          <button
            onClick={(e) => {
              e.stopPropagation();
              onDelete(node.id);
            }}
            className="text-white hover:bg-white/20 rounded p-1"
          >
            <X size={14} />
          </button>
        </div>

        <div className="p-3">
          {node.type === 'llm' && (
            <div className="space-y-2">
              <div className="text-xs">
                <span className="font-semibold">Provider:</span> {node.provider || 'Auto'}
              </div>
              <div className="text-xs">
                <span className="font-semibold">Model:</span> {node.model || 'Auto-select'}
              </div>
              {node.modelInfo && (
                <div className="flex gap-2 text-xs mt-2">
                  <span className="flex items-center gap-1 text-green-600">
                    <DollarSign size={12} /> ${node.modelInfo.cost}
                  </span>
                  <span className="flex items-center gap-1 text-blue-600">
                    <Zap size={12} /> {node.modelInfo.speed}/5
                  </span>
                  {node.modelInfo.local && (
                    <span className="flex items-center gap-1 text-purple-600">
                      <Lock size={12} /> Local
                    </span>
                  )}
                </div>
              )}
            </div>
          )}

          {node.type === 'camera' && (
            <div className="text-xs">
              <div>Source: {node.source || 'Webcam'}</div>
              <div>FPS: {node.fps || 2}</div>
            </div>
          )}

          {node.type === 'agent_router' && (
            <div className="text-xs">
              <div className="font-semibold">AI Decision Point</div>
              <div className="text-gray-600 mt-1">Routes based on analysis</div>
            </div>
          )}

          {node.output && (
            <div className="mt-2 p-2 bg-gray-50 rounded text-xs">
              <div className="font-semibold">Output:</div>
              <div className="text-gray-600 truncate">{node.output}</div>
            </div>
          )}

          {node.chainOfThought && node.chainOfThought.length > 0 && (
            <div className="mt-2 p-2 bg-blue-50 rounded text-xs max-h-32 overflow-y-auto">
              <div className="font-semibold text-blue-700">💭 Reasoning:</div>
              {node.chainOfThought.map((thought, idx) => (
                <div key={idx} className="text-blue-600 mt-1">• {thought}</div>
              ))}
            </div>
          )}
        </div>

        {/* Connection points */}
        <div className="absolute -left-2 top-1/2 w-4 h-4 bg-blue-500 rounded-full border-2 border-white cursor-pointer hover:scale-125 transition-transform" />
        <div 
          className="absolute -right-2 top-1/2 w-4 h-4 bg-green-500 rounded-full border-2 border-white cursor-pointer hover:scale-125 transition-transform"
          onClick={(e) => {
            e.stopPropagation();
            onConnect(node.id);
          }}
        />
      </div>
    </div>
  );
};

// Configuration Panel
const ConfigPanel = ({ selectedNode, updateNode }) => {
  if (!selectedNode) {
    return (
      <div className="p-4 text-gray-500 text-center">
        Select a node to configure
      </div>
    );
  }

  const updateField = (field, value) => {
    updateNode(selectedNode.id, field, value);
  };

  return (
    <div className="p-4 space-y-4 overflow-y-auto h-full">
      <div>
        <h3 className="font-semibold text-lg mb-2">{selectedNode.label}</h3>
      </div>

      {selectedNode.type === 'llm' && (
        <div className="space-y-3">
          <div>
            <label className="block text-sm font-medium mb-1">Provider</label>
            <select
              className="w-full border rounded p-2 text-sm"
              value={selectedNode.provider || 'auto'}
              onChange={(e) => {
                updateField('provider', e.target.value);
                updateField('model', null);
              }}
            >
              <option value="auto">Auto-select</option>
              {Object.entries(aiModels).map(([key, provider]) => (
                <option key={key} value={key}>{provider.name}</option>
              ))}
            </select>
          </div>

          {selectedNode.provider && selectedNode.provider !== 'auto' && (
            <div>
              <label className="block text-sm font-medium mb-1">Model</label>
              <select
                className="w-full border rounded p-2 text-sm"
                value={selectedNode.model || ''}
                onChange={(e) => {
                  const model = aiModels[selectedNode.provider].models.find(m => m.id === e.target.value);
                  updateField('model', e.target.value);
                  updateField('modelInfo', model);
                }}
              >
                <option value="">Select model</option>
                {aiModels[selectedNode.provider].models.map(model => (
                  <option key={model.id} value={model.id}>
                    {model.name} - ${model.cost}/call
                  </option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label className="block text-sm font-medium mb-1">Temperature: {selectedNode.temperature || 0.7}</label>
            <input
              type="range"
              min="0"
              max="1"
              step="0.1"
              value={selectedNode.temperature || 0.7}
              onChange={(e) => updateField('temperature', parseFloat(e.target.value))}
              className="w-full"
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">Max Cost (per call)</label>
            <input
              type="number"
              step="0.001"
              value={selectedNode.maxCost || 0.05}
              onChange={(e) => updateField('maxCost', parseFloat(e.target.value))}
              className="w-full border rounded p-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">Privacy Level</label>
            <select
              className="w-full border rounded p-2 text-sm"
              value={selectedNode.privacyLevel || 'low'}
              onChange={(e) => updateField('privacyLevel', e.target.value)}
            >
              <option value="low">Low (Any cloud)</option>
              <option value="medium">Medium (Enterprise cloud)</option>
              <option value="high">High (Local only)</option>
            </select>
          </div>

          <div className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={selectedNode.streaming || false}
              onChange={(e) => updateField('streaming', e.target.checked)}
              className="rounded"
            />
            <label className="text-sm">Enable Streaming</label>
          </div>
        </div>
      )}

      {selectedNode.type === 'camera' && (
        <div className="space-y-3">
          <div>
            <label className="block text-sm font-medium mb-1">Camera Source</label>
            <select
              className="w-full border rounded p-2 text-sm"
              value={selectedNode.source || 'webcam'}
              onChange={(e) => updateField('source', e.target.value)}
            >
              <option value="webcam">Webcam</option>
              <option value="rtsp">RTSP Stream</option>
              <option value="url">HTTP URL</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">Capture FPS</label>
            <input
              type="number"
              value={selectedNode.fps || 2}
              onChange={(e) => updateField('fps', parseInt(e.target.value))}
              className="w-full border rounded p-2 text-sm"
            />
          </div>

          <div className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={selectedNode.detectMotion || false}
              onChange={(e) => updateField('detectMotion', e.target.checked)}
            />
            <label className="text-sm">Motion Detection</label>
          </div>
        </div>
      )}

      {selectedNode.type === 'schedule' && (
        <div className="space-y-3">
          <div>
            <label className="block text-sm font-medium mb-1">Interval</label>
            <select
              className="w-full border rounded p-2 text-sm"
              value={selectedNode.interval || '5min'}
              onChange={(e) => updateField('interval', e.target.value)}
            >
              <option value="1min">Every 1 minute</option>
              <option value="5min">Every 5 minutes</option>
              <option value="15min">Every 15 minutes</option>
              <option value="1hour">Every hour</option>
              <option value="1day">Daily</option>
            </select>
          </div>
        </div>
      )}

      {selectedNode.type === 'email' && (
        <div className="space-y-3">
          <div>
            <label className="block text-sm font-medium mb-1">To</label>
            <input
              type="email"
              placeholder="user@example.com"
              value={selectedNode.to || ''}
              onChange={(e) => updateField('to', e.target.value)}
              className="w-full border rounded p-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Subject</label>
            <input
              type="text"
              placeholder="Email subject"
              value={selectedNode.subject || ''}
              onChange={(e) => updateField('subject', e.target.value)}
              className="w-full border rounded p-2 text-sm"
            />
          </div>
        </div>
      )}
    </div>
  );
};

// Main App
const AIWorkflowBuilder = () => {
  const [nodes, setNodes] = useState([]);
  const [selectedNodeId, setSelectedNodeId] = useState(null);
  const [isExecuting, setIsExecuting] = useState(false);
  const [executionLog, setExecutionLog] = useState([]);
  const [executingNodeId, setExecutingNodeId] = useState(null);
  const [connectingFrom, setConnectingFrom] = useState(null);
  const [connections, setConnections] = useState([]);

  const selectedNode = nodes.find(n => n.id === selectedNodeId);

  const addNode = (type, category) => {
    const nodeConfig = nodeTypes[category].nodes.find(n => n.type === type);
    const newNode = {
      id: `${type}_${Date.now()}`,
      type: type,
      label: nodeConfig.label,
      icon: nodeConfig.icon,
      color: nodeTypes[category].color,
      position: { x: 100 + Math.random() * 300, y: 100 + Math.random() * 300 },
      provider: 'auto',
      model: 'auto',
      temperature: 0.7,
      maxCost: 0.05,
      privacyLevel: 'low',
    };
    setNodes([...nodes, newNode]);
  };

  const deleteNode = (id) => {
    setNodes(nodes.filter(n => n.id !== id));
    setConnections(connections.filter(c => c.from !== id && c.to !== id));
    if (selectedNodeId === id) setSelectedNodeId(null);
  };

  const updateNode = (id, field, value) => {
    setNodes(nodes.map(n => n.id === id ? { ...n, [field]: value } : n));
  };

  const handleConnect = (nodeId) => {
    if (connectingFrom === null) {
      setConnectingFrom(nodeId);
    } else if (connectingFrom !== nodeId) {
      setConnections([...connections, { from: connectingFrom, to: nodeId }]);
      setConnectingFrom(null);
    }
  };

  const executeWorkflow = async () => {
    setIsExecuting(true);
    setExecutionLog([]);

    const sortedNodes = [...nodes].sort((a, b) => a.position.x - b.position.x);

    for (const node of sortedNodes) {
      setExecutingNodeId(node.id);
      setExecutionLog(log => [...log, `⚡ Executing: ${node.label}`]);

      await new Promise(resolve => setTimeout(resolve, 1500));

      if (node.type === 'llm') {
        const thoughts = [
          'Analyzing input data...',
          `Using ${node.model || 'auto-selected model'}`,
          'Generating response...',
        ];
        updateNode(node.id, 'chainOfThought', thoughts);
        updateNode(node.id, 'output', 'Analysis complete. Document summarized.');
        setExecutionLog(log => [...log, `✓ ${node.label}: Generated response`]);
      }

      if (node.type === 'camera') {
        updateNode(node.id, 'output', 'Frame captured: 1920x1080');
        setExecutionLog(log => [...log, `✓ ${node.label}: Frame captured`]);
      }

      if (node.type === 'agent_router') {
        const decision = Math.random() > 0.5 ? 'High Priority Route' : 'Normal Route';
        updateNode(node.id, 'chainOfThought', [
          'Analyzing conditions...',
          'Evaluating priority level...',
          `Decision: ${decision}`,
        ]);
        updateNode(node.id, 'output', decision);
        setExecutionLog(log => [...log, `✓ ${node.label}: ${decision}`]);
      }

      if (node.type === 'email') {
        setExecutionLog(log => [...log, `✓ ${node.label}: Email sent to ${node.to || 'recipient'}`]);
      }

      await new Promise(resolve => setTimeout(resolve, 500));
    }

    setExecutingNodeId(null);
    setExecutionLog(log => [...log, '✅ Workflow completed successfully']);
    setIsExecuting(false);
  };

  return (
    <div className="h-screen flex flex-col bg-gray-100">
      {/* Header */}
      <div className="bg-white border-b px-4 py-3 flex items-center justify-between shadow-sm">
        <div className="flex items-center gap-3">
          <Zap className="text-purple-600" size={24} />
          <h1 className="text-xl font-bold">AI Workflow Builder</h1>
          <span className="text-xs bg-purple-100 text-purple-700 px-2 py-1 rounded">Multi-Model</span>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={executeWorkflow}
            disabled={isExecuting || nodes.length === 0}
            className={`flex items-center gap-2 px-4 py-2 rounded font-medium ${
              isExecuting || nodes.length === 0
                ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
                : 'bg-green-500 text-white hover:bg-green-600'
            }`}
          >
            {isExecuting ? <Pause size={16} /> : <Play size={16} />}
            {isExecuting ? 'Running...' : 'Execute Workflow'}
          </button>
        </div>
      </div>

      <div className="flex flex-1 overflow-hidden">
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
        </div>

        {/* Canvas */}
        <div className="flex-1 relative bg-gradient-to-br from-gray-50 to-gray-100 overflow-hidden">
          <svg className="absolute inset-0 w-full h-full pointer-events-none">
            <defs>
              <pattern id="grid" width="20" height="20" patternUnits="userSpaceOnUse">
                <circle cx="1" cy="1" r="1" fill="#e5e7eb" />
              </pattern>
            </defs>
            <rect width="100%" height="100%" fill="url(#grid)" />

            {connections.map((conn, idx) => {
              const fromNode = nodes.find(n => n.id === conn.from);
              const toNode = nodes.find(n => n.id === conn.to);
              if (!fromNode || !toNode) return null;

              return (
                <line
                  key={idx}
                  x1={fromNode.position.x + 220}
                  y1={fromNode.position.y + 40}
                  x2={toNode.position.x}
                  y2={toNode.position.y + 40}
                  stroke="#3b82f6"
                  strokeWidth="2"
                  markerEnd="url(#arrowhead)"
                />
              );
            })}

            <defs>
              <marker id="arrowhead" markerWidth="10" markerHeight="10" refX="9" refY="3" orient="auto">
                <polygon points="0 0, 10 3, 0 6" fill="#3b82f6" />
              </marker>
            </defs>
          </svg>

          {nodes.map(node => (
            <CanvasNode
              key={node.id}
              node={node}
              onSelect={setSelectedNodeId}
              onDelete={deleteNode}
              isSelected={selectedNodeId === node.id}
              onConnect={handleConnect}
              isExecuting={executingNodeId === node.id}
            />
          ))}

          {connectingFrom && (
            <div className="absolute top-4 left-4 bg-blue-500 text-white px-3 py-2 rounded-lg shadow-lg text-sm">
              Click another node to connect
            </div>
          )}

          {/* Execution Log */}
          {executionLog.length > 0 && (
            <div className="absolute bottom-4 left-4 bg-white rounded-lg shadow-xl p-4 max-w-md max-h-64 overflow-y-auto">
              <h3 className="font-semibold mb-2 flex items-center gap-2">
                <Zap size={16} className="text-blue-500" />
                Execution Log
              </h3>
              <div className="space-y-1">
                {executionLog.map((log, idx) => (
                  <div key={idx} className="text-sm text-gray-700 font-mono">
                    {log}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right Sidebar - Configuration */}
        <div className="w-80 bg-white border-l overflow-y-auto">
          <div className="p-4 border-b">
            <h2 className="font-semibold text-gray-700">Configuration</h2>
          </div>
          <ConfigPanel selectedNode={selectedNode} updateNode={updateNode} />

          {/* Model Info */}
          <div className="p-4 border-t">
            <h3 className="font-semibold mb-3 text-sm">Available AI Models</h3>
            <div className="space-y-3">
              {Object.entries(aiModels).map(([provider, config]) => (
                <div key={provider} className="text-xs border-l-2 border-purple-400 pl-2">
                  <div className="font-medium text-gray-700">{config.name}</div>
                  <div className="text-gray-500">{config.models.length} models available</div>
                  <div className="text-gray-400 mt-1">
                    {config.models.some(m => m.local) && '🔒 Local options'}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AIWorkflowBuilder;