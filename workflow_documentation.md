# AI Workflow Builder - Complete Documentation

## Table of Contents
1. [Project Overview](#project-overview)
2. [Architecture](#architecture)
3. [Technology Stack](#technology-stack)
4. [Setup Instructions](#setup-instructions)
5. [Data Flow](#data-flow)
6. [Component Structure](#component-structure)
7. [Node Types & Configuration](#node-types--configuration)
8. [AI Model Integration](#ai-model-integration)
9. [Workflow Execution Logic](#workflow-execution-logic)
10. [API Endpoints](#api-endpoints)
11. [Prompts & AI Instructions](#prompts--ai-instructions)
12. [Database Schema](#database-schema)
13. [Deployment Guide](#deployment-guide)

---

## Project Overview

### Purpose
A visual AI workflow orchestration platform that allows users to:
- Build workflows with drag-and-drop nodes (like n8n)
- Integrate multiple AI models (OpenAI, Azure, Anthropic, Ollama, Groq)
- Monitor documents and websites for changes
- Analyze camera feeds in real-time
- View AI chain-of-thought reasoning
- Execute automated tasks locally or via cloud APIs

### Key Features
- **Multi-Model Support**: Dynamically switch between cloud and local AI models
- **Visual Builder**: Drag-and-drop canvas for workflow creation
- **Agent Orchestration**: LangGraph-style state management with conditional routing
- **Chain of Thought**: Visualize AI reasoning at each decision point
- **Real-time Monitoring**: Camera feeds, document changes, web scraping
- **Cost Optimization**: Auto-select models based on cost/speed/privacy requirements

---

## Architecture

```
┌─────────────────────────────────────────────────────────┐
│                    Frontend (React)                     │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐ │
│  │   Canvas     │  │Configuration │  │  Execution   │ │
│  │   Builder    │  │    Panel     │  │     Log      │ │
│  └──────────────┘  └──────────────┘  └──────────────┘ │
└─────────────────────┬───────────────────────────────────┘
                      │ WebSocket / REST API
┌─────────────────────┴───────────────────────────────────┐
│                 Backend (FastAPI/Python)                │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐ │
│  │   Workflow   │  │     Model    │  │    Agent     │ │
│  │    Engine    │  │    Router    │  │  Executor    │ │
│  └──────────────┘  └──────────────┘  └──────────────┘ │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐ │
│  │   Camera     │  │   Document   │  │     Task     │ │
│  │   Handler    │  │   Monitor    │  │   Scheduler  │ │
│  └──────────────┘  └──────────────┘  └──────────────┘ │
└─────────────────────┬───────────────────────────────────┘
                      │
┌─────────────────────┴───────────────────────────────────┐
│              External Services & Storage                │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐ │
│  │   OpenAI     │  │  Anthropic   │  │    Ollama    │ │
│  │     API      │  │     API      │  │   (Local)    │ │
│  └──────────────┘  └──────────────┘  └──────────────┘ │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐ │
│  │  PostgreSQL  │  │    Redis     │  │   Vector DB  │ │
│  │  (Workflows) │  │   (State)    │  │  (Embeddings)│ │
│  └──────────────┘  └──────────────┘  └──────────────┘ │
└─────────────────────────────────────────────────────────┘
```

---

## Technology Stack

### Frontend
- **React 18**: UI framework
- **Tailwind CSS**: Styling
- **Lucide React**: Icons
- **Custom Canvas**: Pure React drag-and-drop (no external flow libraries)

### Backend
- **FastAPI**: REST API and WebSocket server
- **LangChain**: AI orchestration framework
- **LangGraph**: State machine for agent workflows
- **Celery**: Background task processing
- **Redis**: State management and caching

### AI Models
- **OpenAI**: GPT-4, GPT-4 Turbo, GPT-3.5 Turbo
- **Azure OpenAI**: Enterprise cloud deployment
- **Anthropic**: Claude 3.5 Sonnet, Claude 3 Haiku
- **Ollama**: Local models (Llama 3, Mistral, LLaVA, CodeLlama)
- **Groq**: Ultra-fast inference API

### Storage
- **PostgreSQL**: Workflows, users, execution logs
- **Redis**: Real-time state, caching, queues
- **ChromaDB/Pinecone**: Vector embeddings for RAG
- **MinIO/S3**: File storage (documents, images)

### Computer Vision
- **OpenCV**: Camera capture and processing
- **YOLOv8**: Object detection
- **FFmpeg**: Video streaming

---

## Setup Instructions

### Prerequisites
```bash
# System requirements
- Node.js 18+
- Python 3.10+
- PostgreSQL 14+
- Redis 7+
- Docker & Docker Compose (optional)
```

### Frontend Setup

```bash
# 1. Clone repository
git clone https://github.com/your-repo/ai-workflow-builder.git
cd ai-workflow-builder/frontend

# 2. Install dependencies
npm install

# 3. Create .env file
cat > .env << EOF
VITE_API_URL=http://localhost:8000
VITE_WS_URL=ws://localhost:8000/ws
EOF

# 4. Start development server
npm run dev
```

### Backend Setup

```bash
# 1. Navigate to backend
cd ../backend

# 2. Create virtual environment
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate

# 3. Install dependencies
pip install -r requirements.txt

# 4. Create .env file
cat > .env << EOF
# Database
DATABASE_URL=postgresql://user:password@localhost:5432/workflow_db
REDIS_URL=redis://localhost:6379/0

# AI Model APIs
OPENAI_API_KEY=sk-...
ANTHROPIC_API_KEY=sk-ant-...
AZURE_OPENAI_KEY=...
AZURE_OPENAI_ENDPOINT=https://...
GROQ_API_KEY=gsk_...

# Ollama (Local)
OLLAMA_BASE_URL=http://localhost:11434

# Storage
S3_BUCKET=workflow-storage
S3_ACCESS_KEY=...
S3_SECRET_KEY=...

# Security
SECRET_KEY=your-secret-key-here
ALGORITHM=HS256
EOF

# 5. Run database migrations
alembic upgrade head

# 6. Start backend server
uvicorn main:app --reload --port 8000

# 7. Start Celery worker (in separate terminal)
celery -A worker worker --loglevel=info

# 8. Start Redis
redis-server
```

### Ollama Setup (Local Models)

```bash
# 1. Install Ollama
curl https://ollama.ai/install.sh | sh

# 2. Pull models
ollama pull llama3:70b
ollama pull llama3:8b
ollama pull mistral
ollama pull llava
ollama pull codellama

# 3. Verify
ollama list
```

### Docker Compose Setup (Recommended)

```bash
# 1. Create docker-compose.yml (see below)
# 2. Start all services
docker-compose up -d

# 3. Check status
docker-compose ps
```

#### docker-compose.yml
```yaml
version: '3.8'

services:
  postgres:
    image: postgres:14
    environment:
      POSTGRES_DB: workflow_db
      POSTGRES_USER: user
      POSTGRES_PASSWORD: password
    ports:
      - "5432:5432"
    volumes:
      - postgres_data:/var/lib/postgresql/data

  redis:
    image: redis:7-alpine
    ports:
      - "6379:6379"
    volumes:
      - redis_data:/data

  backend:
    build: ./backend
    ports:
      - "8000:8000"
    environment:
      - DATABASE_URL=postgresql://user:password@postgres:5432/workflow_db
      - REDIS_URL=redis://redis:6379/0
    depends_on:
      - postgres
      - redis
    volumes:
      - ./backend:/app

  celery:
    build: ./backend
    command: celery -A worker worker --loglevel=info
    environment:
      - DATABASE_URL=postgresql://user:password@postgres:5432/workflow_db
      - REDIS_URL=redis://redis:6379/0
    depends_on:
      - postgres
      - redis

  frontend:
    build: ./frontend
    ports:
      - "5173:5173"
    volumes:
      - ./frontend:/app

volumes:
  postgres_data:
  redis_data:
```

---

## Data Flow

### 1. Workflow Creation Flow

```
User Action → Canvas Update → State Management → Auto-save to Backend

1. User drags node from palette
   ↓
2. Node created with unique ID
   ↓
3. Position set on canvas
   ↓
4. Default configuration applied
   ↓
5. Node added to nodes array
   ↓
6. Canvas re-renders
   ↓
7. Auto-save triggered (debounced)
   ↓
8. POST /api/workflows/{id}/nodes
   ↓
9. Saved to PostgreSQL
```

### 2. Node Configuration Flow

```
User Input → Validation → State Update → Config Persistence

1. User selects node
   ↓
2. Configuration panel displays current settings
   ↓
3. User changes provider (e.g., "openai")
   ↓
4. Available models fetched for that provider
   ↓
5. User selects model (e.g., "gpt-4")
   ↓
6. Model metadata loaded (cost, speed, capabilities)
   ↓
7. Node state updated with new config
   ↓
8. Visual indicators updated (cost badge, local badge)
   ↓
9. Config saved to backend
```

### 3. Workflow Execution Flow

```
Execution Request → Node Sorting → Sequential/Parallel Execution → Result Aggregation

1. User clicks "Execute Workflow"
   ↓
2. Frontend validates workflow (checks connections)
   ↓
3. WebSocket connection established
   ↓
4. POST /api/workflows/{id}/execute
   ↓
5. Backend receives workflow definition
   ↓
6. Nodes sorted by dependency order
   ↓
7. For each node:
   │
   ├─ Check node type
   │  ├─ Trigger → Schedule task
   │  ├─ Input → Fetch data
   │  ├─ AI → Call model API
   │  ├─ Action → Execute action
   │  └─ Control → Evaluate condition
   │
   ├─ Execute node logic
   │  ├─ Prepare input from previous nodes
   │  ├─ Call appropriate handler
   │  ├─ Capture output
   │  └─ Log reasoning (chain of thought)
   │
   ├─ Send progress via WebSocket
   │  ├─ Node ID
   │  ├─ Status (executing/completed/failed)
   │  ├─ Output
   │  └─ Chain of thought
   │
   └─ Store result in workflow state
      ↓
8. All nodes completed
   ↓
9. Final result aggregated
   ↓
10. Execution log saved to database
    ↓
11. WebSocket sends completion message
    ↓
12. Frontend displays results
```

### 4. AI Model Router Flow

```
LLM Node Execution → Router Logic → Model Selection → API Call → Result

1. LLM node needs execution
   ↓
2. Router receives request with constraints:
   - provider: "auto" | "openai" | "anthropic" | "ollama"
   - max_cost: 0.05
   - privacy_level: "low" | "medium" | "high"
   - max_latency_ms: 5000
   ↓
3. Router applies selection logic:
   
   IF privacy_level == "high":
       → Use Ollama (local model)
   
   ELSE IF max_cost < 0.001:
       → Try Ollama first
       → Fallback to Groq (fast & cheap)
   
   ELSE IF max_latency_ms < 2000:
       → Use Groq (ultra-fast)
   
   ELSE IF capabilities include "vision":
       → Use GPT-4 Vision or Claude 3.5 Sonnet
   
   ELSE:
       → Use auto-selected best model
   ↓
4. Model selected (e.g., "gpt-4")
   ↓
5. Prepare API call:
   - Format messages
   - Add system prompt
   - Set temperature
   - Enable streaming if configured
   ↓
6. Call API with retry logic
   ↓
7. Stream response chunks (if streaming enabled)
   ↓
8. Parse response
   ↓
9. Calculate actual cost
   ↓
10. Log usage metrics
    ↓
11. Return result to workflow
```

### 5. Camera Analysis Flow

```
Camera Node → Frame Capture → Vision Analysis → Object Detection → Alert

1. Camera node activated
   ↓
2. Check camera source:
   - Webcam → Use browser MediaDevices API
   - RTSP → Connect to stream
   - HTTP → Fetch from URL
   ↓
3. Capture frame at configured FPS (e.g., 2 fps)
   ↓
4. Send frame to backend
   ↓
5. Backend processes frame:
   
   IF motion_detection enabled:
       → Compare with previous frame
       → Calculate difference
       → IF difference > threshold:
           → Motion detected
   
   ↓
6. Run object detection (YOLOv8):
   - Detect objects
   - Get bounding boxes
   - Classification labels
   ↓
7. Send to Vision AI (optional):
   - GPT-4 Vision or LLaVA
   - Prompt: "Describe what's happening in this image"
   - Get detailed analysis
   ↓
8. Store results:
   {
     "timestamp": "2025-09-29T10:30:00Z",
     "objects": ["person", "laptop", "coffee_cup"],
     "description": "Person working at desk with laptop",
     "motion_detected": false
   }
   ↓
9. IF condition met (e.g., person detected):
   → Trigger next nodes (send alert, save image)
   ↓
10. Update frontend with results
```

### 6. Document Monitoring Flow

```
Schedule Trigger → Document Fetch → Change Detection → RAG Query → Alert

1. Scheduled task triggers (e.g., every 5 minutes)
   ↓
2. Fetch document from source:
   - Local file: Read file
   - URL: Scrape webpage
   - API: Call endpoint
   ↓
3. Calculate document hash (SHA-256)
   ↓
4. Compare with previous hash:
   
   IF hash_current != hash_previous:
       → Changes detected
       
       ↓
       Extract changed sections:
       - Use diff algorithm
       - Identify new/modified paragraphs
       
       ↓
       Send to LLM for analysis:
       Prompt: "Summarize the changes in this document"
       
       ↓
       Generate summary
       
       ↓
       Send alert via configured channel:
       - Email
       - Slack
       - Push notification
   
   ELSE:
       → No changes, log and continue
   ↓
5. Update previous hash
   ↓
6. Store change history
```

---

## Component Structure

### Frontend Structure

```
frontend/
├── src/
│   ├── components/
│   │   ├── Canvas/
│   │   │   ├── Canvas.jsx                 # Main canvas container
│   │   │   ├── CanvasNode.jsx            # Individual node component
│   │   │   ├── Connection.jsx            # SVG line connections
│   │   │   └── Grid.jsx                  # Canvas grid background
│   │   │
│   │   ├── Panels/
│   │   │   ├── NodePalette.jsx           # Left sidebar with node types
│   │   │   ├── ConfigPanel.jsx           # Right sidebar configuration
│   │   │   └── ExecutionLog.jsx          # Execution status display
│   │   │
│   │   ├── Nodes/
│   │   │   ├── LLMNode.jsx               # LLM-specific node
│   │   │   ├── CameraNode.jsx            # Camera-specific node
│   │   │   ├── TriggerNode.jsx           # Trigger-specific node
│   │   │   └── BaseNode.jsx              # Base node template
│   │   │
│   │   └── Shared/
│   │       ├── ModelSelector.jsx         # AI model dropdown
│   │       ├── ChainOfThought.jsx        # Reasoning display
│   │       └── StatusIndicator.jsx       # Node status badges
│   │
│   ├── hooks/
│   │   ├── useWorkflow.js                # Workflow state management
│   │   ├── useWebSocket.js               # WebSocket connection
│   │   ├── useCanvas.js                  # Canvas drag/drop logic
│   │   └── useNodeConfig.js              # Node configuration
│   │
│   ├── services/
│   │   ├── api.js                        # REST API calls
│   │   ├── websocket.js                  # WebSocket service
│   │   └── storage.js                    # Local storage
│   │
│   ├── utils/
│   │   ├── nodeTypes.js                  # Node type definitions
│   │   ├── modelConfig.js                # AI model configurations
│   │   └── validation.js                 # Workflow validation
│   │
│   ├── App.jsx                           # Main app component
│   └── main.jsx                          # Entry point
│
├── package.json
└── vite.config.js
```

### Backend Structure

```
backend/
├── app/
│   ├── api/
│   │   ├── v1/
│   │   │   ├── endpoints/
│   │   │   │   ├── workflows.py          # Workflow CRUD
│   │   │   │   ├── nodes.py              # Node operations
│   │   │   │   ├── execution.py          # Execute workflows
│   │   │   │   ├── models.py             # AI model info
│   │   │   │   └── websocket.py          # WebSocket handler
│   │   │   └── api.py                    # API router
│   │   └── deps.py                       # Dependencies
│   │
│   ├── core/
│   │   ├── config.py                     # Configuration
│   │   ├── security.py                   # Authentication
│   │   └── logging.py                    # Logging setup
│   │
│   ├── models/
│   │   ├── workflow.py                   # Workflow SQLAlchemy model
│   │   ├── node.py                       # Node model
│   │   ├── execution.py                  # Execution log model
│   │   └── user.py                       # User model
│   │
│   ├── schemas/
│   │   ├── workflow.py                   # Pydantic schemas
│   │   ├── node.py
│   │   └── execution.py
│   │
│   ├── services/
│   │   ├── workflow_engine.py            # Main execution engine
│   │   ├── model_router.py               # AI model router
│   │   ├── node_executor.py              # Node execution logic
│   │   ├── camera_handler.py             # Camera processing
│   │   ├── document_monitor.py           # Document monitoring
│   │   └── rag_service.py                # RAG for document chat
│   │
│   ├── integrations/
│   │   ├── openai_client.py              # OpenAI integration
│   │   ├── anthropic_client.py           # Anthropic integration
│   │   ├── ollama_client.py              # Ollama integration
│   │   ├── groq_client.py                # Groq integration
│   │   └── azure_client.py               # Azure OpenAI
│   │
│   ├── tasks/
│   │   ├── celery_app.py                 # Celery configuration
│   │   ├── scheduled.py                  # Scheduled tasks
│   │   └── async_execution.py            # Async workflow execution
│   │
│   └── utils/
│       ├── langraph_utils.py             # LangGraph helpers
│       ├── prompt_templates.py           # AI prompts
│       └── validators.py                 # Input validation
│
├── alembic/                              # Database migrations
├── tests/
├── requirements.txt
└── main.py                               # FastAPI app entry
```

---

## Node Types & Configuration

### Node Type Definitions

```javascript
const nodeTypes = {
  // TRIGGER NODES
  trigger: {
    schedule: {
      type: 'schedule',
      label: 'Schedule',
      icon: Clock,
      color: 'bg-blue-500',
      config: {
        interval: '5min',  // 1min, 5min, 15min, 1hour, 1day
        timezone: 'UTC',
        enabled: true
      }
    },
    webhook: {
      type: 'webhook',
      label: 'Webhook',
      icon: Globe,
      color: 'bg-blue-500',
      config: {
        method: 'POST',
        auth: 'none',  // none, bearer, api_key
        path: '/webhook/unique-id'
      }
    },
    file_upload: {
      type: 'file_upload',
      label: 'File Upload',
      icon: FileText,
      color: 'bg-blue-500',
      config: {
        allowed_types: ['pdf', 'txt', 'docx', 'csv'],
        max_size_mb: 10
      }
    }
  },

  // INPUT NODES
  input: {
    camera: {
      type: 'camera',
      label: 'Camera Feed',
      icon: Camera,
      color: 'bg-green-500',
      config: {
        source: 'webcam',  // webcam, rtsp, url
        url: '',
        fps: 2,
        resolution: '1920x1080',
        detect_motion: false,
        motion_threshold: 0.1
      }
    },
    document: {
      type: 'document',
      label: 'Document',
      icon: FileText,
      color: 'bg-green-500',
      config: {
        source: 'upload',  // upload, url, drive
        url: '',
        chunk_size: 1000,
        overlap: 200
      }
    },
    web_scrape: {
      type: 'web_scrape',
      label: 'Web Scraper',
      icon: Globe,
      color: 'bg-green-500',
      config: {
        url: '',
        selector: '',  // CSS selector
        extract: 'text',  // text, html, links
        javascript: false
      }
    }
  },

  // AI MODEL NODES
  ai: {
    llm: {
      type: 'llm',
      label: 'LLM Call',
      icon: MessageSquare,
      color: 'bg-purple-500',
      config: {
        provider: 'auto',  // auto, openai, anthropic, azure, ollama, groq
        model: 'auto',
        temperature: 0.7,
        max_tokens: 2000,
        max_cost: 0.05,
        privacy_level: 'low',  // low, medium, high
        streaming: false,
        fallbacks: ['gpt-3.5-turbo', 'llama3:8b'],
        system_prompt: '',
        user_prompt: ''
      }
    },
    vision: {
      type: 'vision',
      label: 'Vision Analysis',
      icon: Eye,
      color: 'bg-purple-500',
      config: {
        provider: 'auto',  // auto, openai, anthropic, ollama
        model: 'gpt-4-vision',  // gpt-4-vision, claude-3.5-sonnet, llava
        detail: 'high',  // low, high
        prompt: 'Describe what you see in this image'
      }
    },
    embedding: {
      type: 'embedding',
      label: 'Embeddings',
      icon: Database,
      color: 'bg-purple-500',
      config: {
        provider: 'openai',  // openai, azure, ollama
        model: 'text-embedding-3-small',
        dimensions: 1536
      }
    }
  },

  // ACTION NODES
  action: {
    email: {
      type: 'email',
      label: 'Send Email',
      icon: Mail,
      color: 'bg-orange-500',
      config: {
        to: '',
        subject: '',
        body: '',
        use_template: false,
        template_id: null
      }
    },
    save: {
      type: 'save',
      label: 'Save Data',
      icon: Save,
      color: 'bg-orange-500',
      config: {
        destination: 'database',  // database, file, s3
        format: 'json',  // json, csv, txt
        path: ''
      }
    },
    api_call: {
      type: 'api_call',
      label: 'API Call',
      icon: Globe,
      color: 'bg-orange-500',
      config: {
        method: 'POST',
        url: '',
        headers: {},
        body: {},
        auth: 'none'
      }
    }
  },

  // CONTROL NODES
  control: {
    condition: {
      type: 'condition',
      label: 'Condition',
      icon: GitBranch,
      color: 'bg-yellow-500',
      config: {
        operator: 'equals',  // equals, contains, greater_than, less_than
        value: '',
        true_path: null,
        false_path: null
      }
    },
    agent_router: {
      type: 'agent_router',
      label: 'Agent Router',
      icon: Zap,
      color: 'bg-yellow-500',
      config: {
        prompt: 'Analyze the input and decide which path to take',
        paths: [],
        reasoning: true
      }
    },
    code: {
      type: 'code',
      label: 'Code',
      icon: Code,
      color: 'bg-yellow-500',
      config: {
        language: 'python',  // python, javascript
        code: '',
        timeout: 30
      }
    }
  }
};
```

---

## AI Model Integration

### Model Router Implementation

```python
# backend/app/services/model_router.py

from typing import Dict, Any, Optional, List
from langchain_openai import ChatOpenAI
from langchain_anthropic import ChatAnthropic
from langchain_community.llms import Ollama
from langchain_google_genai import ChatGoogleGenerativeAI

class ModelRouter:
    """
    Intelligent AI model router that selects the best model
    based on requirements and constraints.
    """
    
    def __init__(self):
        self.providers = {}
        self._initialize_providers()
        self.usage_stats = {}
    
    def _initialize_providers(self):
        """Initialize all available AI providers"""
        
        # OpenAI
        if os.getenv("OPENAI_API_KEY"):
            self.providers["openai"] = {
                "client": ChatOpenAI,
                "models": {
                    "gpt-4": {
                        "cost_per_1k_tokens": 0.03,
                        "speed_rating": 2,
                        "capabilities": ["text", "vision", "function"],
                        "context_window": 8192
                    },
                    "gpt-4-turbo": {
                        "cost_per_1k_tokens": 0.01,
                        "speed_rating": 3,
                        "capabilities": ["text", "vision", "function"],
                        "context_window": 128000
                    },
                    "gpt-3.5-turbo": {
                        "cost_per_1k_tokens": 0.001,
                        "speed_rating": 4,
                        "capabilities": ["text", "function"],
                        "context_window": 16385
                    }
                }
            }
        
        # Anthropic
        if os.getenv("ANTHROPIC_API_KEY"):
            self.providers["anthropic"] = {
                "client": ChatAnthropic,
                "models": {
                    "claude-3.5-sonnet": {
                        "cost_per_1k_tokens": 0.015,
                        "speed_rating": 3,
                        "capabilities": ["text", "vision", "function"],
                        "context_window": 200000
                    },
                    "claude-3-haiku": {
                        "cost_per_1k_tokens": 0.0008,
                        "speed_rating": 5,
                        "capabilities": ["text"],
                        "context_window": 200000
                    }
                }
            }
        
        # Azure OpenAI
        if os.getenv("AZURE_OPENAI_KEY"):
            self.providers["azure"] = {
                "client": ChatOpenAI,
                "models": {
                    "azure-gpt-4": {
                        "cost_per_1k_tokens": 0.03,
                        "speed_rating": 2,
                        "capabilities": ["text", "vision", "function"],
                        "context_window": 8192
                    }
                }
            }
        
        # Ollama (Local)
        self.providers["ollama"] = {
            "client": Ollama,
            "models": {
                "llama3:70b": {
                    "cost_per_1k_tokens": 0,
                    "speed_rating": 2,
                    "capabilities": ["text"],
                    "context_window": 8192,
                    "local": True
                },
                "llama3:8b": {
```

---

# Implementation Steps, Logic, and Rationale

## 1. Environment & Tooling Setup

- **Why:** Ensures reproducibility, easy onboarding, and platform compatibility.
- **Steps:**
  - Install Homebrew (macOS) for package management.
  - Use Docker Desktop or Podman for container orchestration. Podman is rootless and more secure, but Docker is more widely supported.
  - Install Python 3.8+ for backend, Node.js 18+ for frontend.
  - Use virtual environments (`python3 -m venv venv`) to isolate backend dependencies.
  - Use `npm` for frontend package management.

## 2. Service Orchestration (Docker/Podman)

- **Why:** Simplifies multi-service management, ensures consistent environments, and enables easy scaling.
- **Logic:**
  - Each service (Postgres, Redis, Backend, Celery, Frontend) runs in its own container.
  - Volumes persist data for Postgres and Redis.
  - Environment variables are used for configuration and secrets.
  - `depends_on` ensures correct startup order.

## 3. Backend Architecture & Logic

- **Why:** FastAPI provides async API endpoints, Celery handles background tasks, SQLAlchemy manages database models.
- **Logic:**
  - FastAPI exposes REST endpoints for workflow CRUD and execution.
  - Celery processes long-running tasks (AI calls, monitoring, etc.) asynchronously.
  - SQLAlchemy models define workflows, nodes, and execution logs.
  - Redis is used for state and task queueing.
  - Relative imports require running from project root for package context.

## 4. Frontend Architecture & Logic

- **Why:** React enables a dynamic UI, Tailwind CSS provides utility-first styling, Vite offers fast builds.
- **Logic:**
  - Main UI is a drag-and-drop canvas for workflow creation.
  - Node palette, configuration panel, and execution log are core components.
  - API calls to backend for saving/loading/executing workflows.
  - Real-time updates via polling or WebSockets (future enhancement).

## 5. Node Types & AI Model Integration

- **Why:** Supports flexible workflows and multi-model orchestration.
- **Logic:**
  - Node types include: AI model, document monitor, camera feed, web scraper, email, conditional router.
  - Each node has configurable parameters (model, prompt, source, etc.).
  - Backend routes tasks to appropriate model/API based on node config.
  - Chain-of-thought visualization shows reasoning at each step.

## 6. Troubleshooting & Platform Notes

- **Why:** Ensures smooth development and deployment across platforms.
- **Logic:**
  - On macOS, use `source venv/bin/activate` for Python venv.
  - On Windows, use `venv\Scripts\activate`.
  - Always run backend from project root for relative imports.
  - Use `chmod +x run.sh` to make shell scripts executable.
  - If `docker` or `podman` is not found, install via Homebrew or official installer.

## 7. Rationale for Technology Choices

- **FastAPI:** Modern, async, easy to use, great for REST APIs.
- **Celery:** Robust background task processing.
- **React:** Flexible, component-based UI.
- **Tailwind CSS:** Rapid UI development.
- **Docker/Podman:** Containerization for reproducibility and scaling.
- **Postgres/Redis:** Reliable storage and state management.

---

This section documents the reasoning and steps behind each part of the AI Workflow Builder, ensuring maintainability and clarity for future development.

---

# Podman Setup & Troubleshooting Guide (macOS)

## Step-by-Step Instructions

1. **Install Homebrew (if not present):**
   - Why: Homebrew is the easiest way to install Podman and dependencies on macOS.
   - Command:
     ```sh
     /bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"
     ```

2. **Add Homebrew to your PATH:**
   - Why: Ensures `brew` is available in your terminal.
   - Command:
     ```sh
     echo 'eval "$(/opt/homebrew/bin/brew shellenv)"' >> /Users/$USER/.zprofile
     eval "$(/opt/homebrew/bin/brew shellenv)"
     ```

3. **Install Podman and Podman Compose:**
   - Why: Podman is a Docker-compatible container engine; Podman Compose runs multi-container setups.
   - Command:
     ```sh
     brew install podman podman-compose
     ```

4. **Initialize Podman VM:**
   - Why: Podman needs a Linux VM to run containers on macOS.
   - Command:
     ```sh
     podman machine init
     ```
   - If you see `VM already exists`, skip to the next step.

5. **Start Podman VM:**
   - Why: The VM must be running to use Podman.
   - Command:
     ```sh
     podman machine start
     ```

6. **Create Dockerfiles for Backend and Frontend:**
   - Why: Required for Podman Compose to build images.
   - Backend Dockerfile:
     ```dockerfile
     FROM python:3.13-slim
     WORKDIR /app
     COPY requirements.txt .
     RUN pip install --no-cache-dir -r requirements.txt
     COPY . .
     CMD ["uvicorn", "main:app", "--host", "0.0.0.0", "--port", "8000"]
     ```
   - Frontend Dockerfile:
     ```dockerfile
     FROM node:18-alpine
     WORKDIR /app
     COPY package*.json ./
     RUN npm install
     COPY . .
     EXPOSE 5173
     CMD ["npm", "run", "dev"]
     ```

7. **Run Podman Compose:**
   - Why: Builds and starts all services as defined in `docker-compose.yml`.
   - Command:
     ```sh
     podman-compose up --build
     ```

## Troubleshooting

- If you see `command not found: brew`, Homebrew is not installed or not in your PATH. Follow step 2 above.
- If you see `Dockerfile not found`, ensure both `backend/Dockerfile` and `frontend/Dockerfile` exist.
- If you see `VM already exists`, skip `podman machine init` and just run `podman machine start`.
- If you see permission errors with shell scripts, run `chmod +x run.sh`.
- For Windows, use the provided `run.bat` script instead of Podman.

## Why Podman?

- Podman is rootless, more secure, and compatible with Docker Compose files.
- No daemon required; integrates well with macOS via VM.

---