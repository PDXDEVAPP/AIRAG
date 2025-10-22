"""Optional ONNX/ONNXRuntime detector adapter.
This module provides a Detector class with a simple detect(frame) -> List[dict]
API. If onnxruntime is not available or model_path is None/missing, the adapter
will fall back to a mock detector.
"""
import base64
import logging
import numpy as np
from typing import List, Dict, Optional

logger = logging.getLogger(__name__)

try:
    import onnxruntime as ort
    HAVE_ONNX = True
except Exception:
    ort = None
    HAVE_ONNX = False


class Detector:
    def __init__(self, model_path: Optional[str] = None, provider: str = "CPUExecutionProvider"):
        self.model_path = model_path
        self.session = None
        self.input_name = None
        self.input_shape = None
        self.provider = provider
        if model_path and HAVE_ONNX:
            try:
                self.session = ort.InferenceSession(model_path, providers=[provider])
                self.input_name = self.session.get_inputs()[0].name
                self.input_shape = self.session.get_inputs()[0].shape
                logger.info(f"Loaded ONNX model {model_path}")
            except Exception as e:
                logger.exception(f"Failed to load ONNX model: {e}")
                self.session = None

    def is_ready(self):
        return self.session is not None

    def detect(self, frame) -> List[Dict]:
        """Run model inference and return detections as list of {label,score,bbox}
        bbox is [x,y,w,h] in pixel coordinates relative to frame shape.
        If no real model is available, returns a mock detection list.
        """
        h, w = frame.shape[:2]
        if not self.session:
            # mock: return empty or a sample person box
            return []

        try:
            # Simple preprocessing common for YOLO-style models: resize + normalize
            inp_h, inp_w = 640, 640
            img = frame.copy()
            img = np.asarray(img, dtype=np.uint8)
            img_resized = cv2_resize(img, (inp_w, inp_h))
            img_rgb = img_resized[:, :, ::-1] if img_resized.shape[2] == 3 else img_resized
            img_norm = img_rgb.astype('float32') / 255.0
            # transpose to NCHW
            inp = np.transpose(img_norm, (2, 0, 1))[None, :]
            outputs = self.session.run(None, {self.input_name: inp})

            # Model output parsing is model-specific; attempt robust heuristics for common YOLO outputs
            boxes = []
            # choose first non-empty output
            out = None
            for o in outputs:
                arr = np.asarray(o)
                if arr.size > 0:
                    out = arr
                    break
            if out is None:
                return []

            # normalize shape: if 3D like (1,N,M) take first batch
            if out.ndim == 3 and out.shape[0] == 1:
                out = out[0]

            # support [N, 6+] or [N, 85] etc.
            if out.ndim == 2 and out.shape[1] >= 6:
                for det in out:
                    det = det.astype(float)
                    # find confidence and class index heuristically
                    # Common patterns:
                    # 1) [cx, cy, w, h, conf, cls]
                    # 2) [x1, y1, x2, y2, conf, cls]
                    # 3) [x, y, w, h, conf, prob0, prob1, ...]
                    conf = float(det[4])
                    cls = 0
                    if det.shape[0] > 6:
                        # detect class as argmax of tail probabilities
                        scores = det[5:]
                        cls = int(np.argmax(scores))
                        # if tail contains class scores, the class confidence can be combined
                    else:
                        cls = int(det[5]) if det.shape[0] > 5 else 0

                    x0 = y0 = wbox = hbox = 0
                    # Heuristic: check coordinate ranges
                    a0, a1, a2, a3 = det[0], det[1], det[2], det[3]
                    # if values are in [0,1] likely normalized
                    normalized = (a0 <= 1.01 and a1 <= 1.01 and a2 <= 1.01 and a3 <= 1.01)

                    if not normalized and (a2 > 1.0 and a3 > 1.0):
                        # assume x1,y1,x2,y2 pixel coords
                        x1 = float(a0)
                        y1 = float(a1)
                        x2 = float(a2)
                        y2 = float(a3)
                        x0 = max(0, min(x1, x2))
                        y0 = max(0, min(y1, y2))
                        wbox = max(0, abs(x2 - x1))
                        hbox = max(0, abs(y2 - y1))
                    else:
                        # assume center format (cx,cy,w,h) normalized -> convert to pixels
                        cx = float(a0)
                        cy = float(a1)
                        bw = float(a2)
                        bh = float(a3)
                        # if normalized, scale by frame size
                        if normalized:
                            cx *= w
                            cy *= h
                            bw *= w
                            bh *= h
                        # if not normalized but still center format, treat values as pixels
                        x0 = max(0, cx - bw / 2)
                        y0 = max(0, cy - bh / 2)
                        wbox = bw
                        hbox = bh

                    boxes.append({"label": str(int(cls)), "score": float(conf), "bbox": [int(round(x0)), int(round(y0)), int(round(wbox)), int(round(hbox))]})

            return boxes
        except Exception as e:
            logger.exception(f"ONNX inference failed: {e}")
            return []


def cv2_resize(img, size):
    # Lazy import to avoid import requirement when not used
    try:
        import cv2
    except Exception:
        raise
    return cv2.resize(img, size)
