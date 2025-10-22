from celery import Celery
import os
from dotenv import load_dotenv
import requests

load_dotenv()

CELERY_BROKER_URL = os.getenv("REDIS_URL", "redis://localhost:6379/0")
CELERY_RESULT_BACKEND = CELERY_BROKER_URL

celery_app = Celery(
    "worker",
    broker=CELERY_BROKER_URL,
    backend=CELERY_RESULT_BACKEND
)

OLLAMA_BASE_URL = os.getenv("OLLAMA_BASE_URL", "http://localhost:11434")
AZURE_OPENAI_KEY = os.getenv("AZURE_OPENAI_KEY", "")
AZURE_OPENAI_ENDPOINT = os.getenv("AZURE_OPENAI_ENDPOINT", "")

@celery_app.task
def execute_workflow_task(workflow_id: int):
    from main import SessionLocal, models
    db = SessionLocal()
    wf = db.query(models.Workflow).filter(models.Workflow.id == workflow_id).first()
    if not wf:
        return {"status": "error", "log": ["Workflow not found"]}
    definition = wf.definition or {}
    nodes = definition.get("nodes", [])
    log = []
    for node in nodes:
        node_type = node.get('type', 'unknown')
        label = node.get('label', node_type)
        try:
            if node_type == 'llm' or node_type in ['openai', 'azure', 'anthropic', 'ollama', 'groq']:
                provider = node.get('provider', node_type)
                prompt = node.get('prompt', 'Hello, world!')
                if provider == 'ollama':
                    # Call Ollama API
                    try:
                        response = requests.post(f"{OLLAMA_BASE_URL}/api/generate", json={
                            "model": node.get('model', 'llama3:8b'),
                            "prompt": prompt
                        })
                        result = response.json()
                        log.append(f"Ollama: {result.get('response', 'No response')}")
                    except Exception as e:
                        log.append(f"Ollama error: {str(e)}")
                elif provider == 'azure':
                    # Call Azure OpenAI API
                    try:
                        headers = {
                            "api-key": AZURE_OPENAI_KEY,
                            "Content-Type": "application/json"
                        }
                        data = {
                            "messages": [{"role": "user", "content": prompt}],
                            "max_tokens": 128
                        }
                        response = requests.post(
                            f"{AZURE_OPENAI_ENDPOINT}/openai/deployments/{node.get('model', 'azure-gpt-4')}/chat/completions?api-version=2023-03-15-preview",
                            headers=headers, json=data
                        )
                        result = response.json()
                        content = result.get('choices', [{}])[0].get('message', {}).get('content', '')
                        log.append(f"Azure OpenAI: {content}")
                    except Exception as e:
                        log.append(f"Azure OpenAI error: {str(e)}")
                else:
                    # Simulate LLM call
                    log.append(f"LLM Node '{label}': Simulated response.")
            elif node_type == 'email':
                # Scaffold: Simulate sending an email
                to = node.get('to', 'user@example.com')
                subject = node.get('subject', 'No subject')
                log.append(f"Email Node '{label}': Simulated sending email to {to} with subject '{subject}'")
            elif node_type == 'document':
                # Simulate document monitoring
                source = node.get('source', 'document.pdf')
                log.append(f"Document Monitor Node '{label}': Simulated monitoring {source}")
            elif node_type == 'website':
                # Simulate website monitoring
                url = node.get('url', 'https://example.com')
                log.append(f"Website Monitor Node '{label}': Simulated monitoring {url}")
            elif node_type == 'camera':
                # Simulate camera feed analysis
                camera_id = node.get('camera_id', 'default')
                log.append(f"Camera Node '{label}': Simulated analyzing feed from camera {camera_id}")
            elif node_type == 'scraper':
                # Simulate web scraping
                url = node.get('url', 'https://example.com')
                log.append(f"Web Scraper Node '{label}': Simulated scraping {url}")
            elif node_type == 'router':
                # Simulate conditional routing
                condition = node.get('condition', 'true')
                log.append(f"Router Node '{label}': Simulated routing with condition '{condition}'")
            elif node_type == 'delay':
                # Simulate delay
                seconds = node.get('seconds', 1)
                log.append(f"Delay Node '{label}': Simulated waiting {seconds} seconds")
            elif node_type == 'database':
                # Simulate database operation
                db_action = node.get('action', 'read')
                log.append(f"Database Node '{label}': Simulated {db_action} operation")
            elif node_type == 'code':
                # Simulate code execution
                code = node.get('code', 'print("Hello")')
                log.append(f"Code Node '{label}': Simulated running code: {code}")
            else:
                log.append(f"Processed node: {label}")
        except Exception as e:
            log.append(f"Error processing node '{label}': {str(e)}")
    return {"status": "completed", "log": log}
