# Activate venv and run the API
```bash
source venv/bin/activate
uvicorn main:app --reload --port 8000
```

## Camera API

Register a camera (example):

```bash
curl -X POST 'http://localhost:8000/api/cameras' \
	-H 'Content-Type: application/json' \
	-d '{"name":"Front Door","stream_url":"0","mode":"opencv","fps":5,"model_path":"/absolute/path/to/your/yolov8.onnx"}'
```

Notes:
- `model_path` supports local filesystem paths and remote URIs (http(s) or s3://, gs://). Local paths will be checked for existence at registration time.
- If `onnxruntime` is installed in the backend venv, the server will also attempt to load the model to verify readiness and will return `model_ready: true` if successful.
- If `onnxruntime` is not installed, registration is allowed but the returned response will include `model_verify_note` indicating the model could not be verified.

Provider selection:

- You can optionally pass `provider` when registering (e.g. `CPUExecutionProvider` or `CUDAExecutionProvider`). The server will pass this provider to the underlying ONNXRuntime session when preloading the model (if `onnxruntime` is installed).


GET cameras example:

```bash
curl 'http://localhost:8000/api/cameras'
```

GET snapshot example:

```bash
curl 'http://localhost:8000/api/cameras/<camera_id>/snapshot'
```

The snapshot response includes `snapshot` (data-url), `detections`, `model_path`, and `model_ready` fields.

Install optional CV/ONNX packages to enable advanced features:

```bash
pip install opencv-python-headless onnxruntime numpy
```

```