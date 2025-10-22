import asyncio
import base64
import json
import logging
import random
from datetime import datetime
from typing import Dict, List, Optional
try:
    import cv2
    HAVE_CV2 = True
except Exception:
    cv2 = None
    HAVE_CV2 = False
try:
    from .cv_adapter import Detector
except Exception:
    try:
        from cv_adapter import Detector
    except Exception:
        Detector = None

logger = logging.getLogger(__name__)


class CameraSource:
    def __init__(self, source_id: str, name: str, stream_url: Optional[str] = None, fps: int = 5, mode: str = "mock"):
        self.id = source_id
        self.name = name
        self.stream_url = stream_url
        self.fps = fps
        self.mode = mode  # 'mock' or 'opencv' etc.
        self.model_path = None
        self.detector = None
        # Indicates whether the configured model was successfully loaded (if applicable)
        self.model_ready = False
        self.running = False
        self.task: Optional[asyncio.Task] = None
        self.last_detections: List[str] = []
        self.events: List[Dict] = []

    async def run(self, broadcast_cb=None):
        logger.info(f"Starting camera source {self.id} ({self.name}) mode={self.mode}")
        self.running = True
        try:
            if self.mode == 'opencv' and HAVE_CV2 and self.stream_url:
                await self._run_opencv(broadcast_cb)
                return

            while self.running:
                # Simple sampler loop, sleep according to fps
                await asyncio.sleep(max(0.1, 1.0 / max(1, self.fps)))
                # Do a fake detection pass (replaceable with real model)
                detections = self._mock_detect()

                # Compare with last and emit events for changes
                added = [d for d in detections if d not in self.last_detections]
                removed = [d for d in self.last_detections if d not in detections]
                timestamp = datetime.utcnow().isoformat()
                if added or removed:
                    event = {
                        "timestamp": timestamp,
                        "camera_id": self.id,
                        "added": added,
                        "removed": removed,
                        "detections": detections,
                    }
                    self.events.append(event)
                    logger.info(f"Camera {self.id} event: {event}")
                    if broadcast_cb:
                        # best-effort broadcast
                        try:
                            await broadcast_cb({"type": "camera_event", "data": event})
                        except Exception:
                            pass

                self.last_detections = detections

        except asyncio.CancelledError:
            logger.info(f"Camera source {self.id} cancelled")
        except Exception as e:
            logger.exception(f"Camera {self.id} error: {e}")
        finally:
            self.running = False

    def stop(self):
        self.running = False
        if self.task and not self.task.done():
            self.task.cancel()

    def snapshot_svg_data_uri(self) -> str:
        """Return a small SVG data URI representing the current snapshot and detections."""
        dt = datetime.utcnow().isoformat()
        dets = ", ".join(self.last_detections) if self.last_detections else "(no detections)"
        svg = f'''<svg xmlns="http://www.w3.org/2000/svg" width="640" height="360">
  <rect width="100%" height="100%" fill="#0f172a" />
  <text x="20" y="40" fill="#fff" font-size="18">Camera: {self.name}</text>
  <text x="20" y="70" fill="#9ca3af" font-size="14">Time: {dt}</text>
  <text x="20" y="100" fill="#60a5fa" font-size="14">Detections: {dets}</text>
  <rect x="20" y="120" width="200" height="120" fill="#0b1020" stroke="#334155" />
  <text x="30" y="150" fill="#fca5a5" font-size="12">[snapshot preview]</text>
</svg>'''
        encoded = base64.b64encode(svg.encode('utf-8')).decode('utf-8')
        return f"data:image/svg+xml;base64,{encoded}"

    def _mock_detect(self) -> List[str]:
        # Randomly return a subset of objects to simulate changes
        candidates = ["person", "laptop", "cup", "box", "dog", "bicycle"]
        # Bias: sometimes empty
        if random.random() < 0.3:
            return []
        count = 1 if random.random() < 0.6 else random.randint(1, 3)
        return random.sample(candidates, min(count, len(candidates)))

    async def _run_opencv(self, broadcast_cb=None):
        """Run capture loop using OpenCV (supports RTSP/USB). This is optional and will only run when cv2 is available."""
        if not HAVE_CV2:
            logger.warning("OpenCV not available, falling back to mock detect")
            return

        cap = None
        try:
            logger.info(f"Opening OpenCV stream: {self.stream_url}")
            cap = cv2.VideoCapture(self.stream_url)
            if not cap.isOpened():
                logger.warning(f"Failed to open capture for {self.stream_url}")
                return

            # compute sampling interval
            interval = max(0.1, 1.0 / max(1, self.fps))
            # initialize optional detector if available
            if self.model_path and Detector is not None:
                try:
                    self.detector = Detector(self.model_path)
                    # If detector has an is_ready or similar, check it, else optimistically set True
                    try:
                        ready = getattr(self.detector, 'is_ready', lambda: True)()
                        self.model_ready = bool(ready)
                    except Exception:
                        self.model_ready = True
                except Exception:
                    self.detector = None

            while self.running and cap.isOpened():
                # Read frame
                ret, frame = cap.read()
                if not ret:
                    await asyncio.sleep(interval)
                    continue

                # Basic change detection: compute simple brightness histogram difference
                try:
                    # If a detector is configured and ready, run it and attach bboxes
                    if self.detector and getattr(self.detector, 'is_ready', lambda: False)():
                        dets = self.detector.detect(frame)
                        detections = [d.get('label', 'obj') for d in dets]
                    else:
                        gray = cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY)
                        hist = cv2.calcHist([gray], [0], None, [16], [0, 256])
                        # Convert hist to a simple fingerprint
                        hist_norm = (hist / (hist.sum() + 1e-6)).flatten().tolist()
                        # Fake detection heuristics: check average brightness
                        avg = float(gray.mean())
                        detections = []
                        if avg < 50:
                            detections.append('dark')
                        if avg > 200:
                            detections.append('bright')

                        # Append motion-like detection by sampling random
                        if random.random() < 0.2:
                            detections.append('person')

                except Exception as e:
                    logger.exception(f"Frame processing failed: {e}")
                    detections = self._mock_detect()

                # Emulate the same event logic
                added = [d for d in detections if d not in self.last_detections]
                removed = [d for d in self.last_detections if d not in detections]
                timestamp = datetime.utcnow().isoformat()
                if added or removed:
                    event = {
                        "timestamp": timestamp,
                        "camera_id": self.id,
                        "added": added,
                        "removed": removed,
                        "detections": detections,
                    }
                    # include bounding boxes if detector returned them
                    if self.detector and dets:
                        event['bboxes'] = dets
                    self.events.append(event)
                    logger.info(f"Camera {self.id} event: {event}")
                    if broadcast_cb:
                        try:
                            await broadcast_cb({"type": "camera_event", "data": event})
                        except Exception:
                            pass

                self.last_detections = detections
                await asyncio.sleep(interval)

        finally:
            try:
                if cap:
                    cap.release()
            except Exception:
                pass


class CameraManager:
    def __init__(self):
        self.cameras: Dict[str, CameraSource] = {}

    def register(self, name: str, stream_url: Optional[str] = None, fps: int = 5, mode: str = "mock", model_path: Optional[str] = None, provider: str = "CPUExecutionProvider") -> Dict:
        cam_id = f"cam-{int(datetime.utcnow().timestamp() * 1000)}-{random.randint(0,999)}"
        cam = CameraSource(cam_id, name, stream_url=stream_url, fps=fps, mode=mode)
        cam.model_path = model_path
        cam.provider = provider
        # Attempt to preload detector at registration time for faster readiness
        if model_path and Detector is not None:
            try:
                det = Detector(model_path, provider=provider)
                cam.detector = det if det.is_ready() else None
                cam.model_ready = bool(getattr(det, 'is_ready', lambda: False)())
            except Exception as e:
                logger.warning(f"Failed to preload detector for camera {cam_id}: {e}")
                cam.detector = None
                cam.model_ready = False
        self.cameras[cam_id] = cam
        return {"id": cam_id, "name": name, "stream_url": stream_url, "fps": fps, "mode": mode, "model_path": model_path}

    def list(self) -> List[Dict]:
        return [
            {
                "id": c.id,
                "name": c.name,
                "stream_url": c.stream_url,
                "fps": c.fps,
                "mode": c.mode,
                "model_path": c.model_path,
                "running": c.running,
            }
            for c in self.cameras.values()
        ]

    def get(self, cam_id: str) -> Optional[CameraSource]:
        return self.cameras.get(cam_id)

    async def start(self, cam_id: str, loop, broadcast_cb=None) -> bool:
        cam = self.get(cam_id)
        if not cam:
            return False
        if cam.running:
            return True
        # schedule background task
        cam.task = loop.create_task(cam.run(broadcast_cb=broadcast_cb))
        return True

    def stop(self, cam_id: str) -> bool:
        cam = self.get(cam_id)
        if not cam:
            return False
        cam.stop()
        return True


manager = CameraManager()
