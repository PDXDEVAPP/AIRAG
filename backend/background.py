import asyncio
import logging
import urllib.request
import time
from typing import Optional
import os
import hashlib
import shutil
import tempfile
from urllib.parse import urlparse

logger = logging.getLogger(__name__)

# Simple in-memory tasks
_tasks = {}

async def _head_check(url: str, timeout: int = 5) -> bool:
    try:
        req = urllib.request.Request(url, method='HEAD')
        with urllib.request.urlopen(req, timeout=timeout) as r:
            return r.status < 400
    except Exception as e:
        logger.debug(f"HEAD check failed for {url}: {e}")
        return False


def _cached_path_for_url(url: str, cache_dir: Optional[str] = None) -> str:
    if cache_dir is None:
        cache_dir = os.path.join(os.path.dirname(__file__), '.model_cache')
    os.makedirs(cache_dir, exist_ok=True)
    # use hash of url
    h = hashlib.sha256(url.encode('utf-8')).hexdigest()
    # try to keep extension if present
    path = urlparse(url).path
    ext = os.path.splitext(path)[1] or '.onnx'
    return os.path.join(cache_dir, f"{h}{ext}")


async def background_download_and_load(model_url: str, attempt_limit: int = 5, delay: int = 5, callback=None):
    """Download remote model to a local cache, retrying on failures, and call callback with local path when ready."""
    key = f"download:{model_url}"
    if key in _tasks:
        return _tasks[key]

    async def _runner():
        attempts = 0
        backoff = delay
        cached = _cached_path_for_url(model_url)
        while attempts < attempt_limit:
            attempts += 1
            # quick reachability check
            ok = await _head_check(model_url)
            if not ok:
                logger.info(f"Download attempt {attempts}: HEAD not reachable for {model_url}")
                await asyncio.sleep(backoff)
                backoff *= 2
                continue

            # attempt download
            try:
                logger.info(f"Downloading model {model_url} -> {cached}")
                # stream download to temp file then move
                with urllib.request.urlopen(model_url, timeout=30) as r:
                    # write to temp
                    fd, tmp = tempfile.mkstemp(dir=os.path.dirname(cached))
                    os.close(fd)
                    with open(tmp, 'wb') as out:
                        shutil.copyfileobj(r, out)
                    # move into place
                    os.replace(tmp, cached)
                logger.info(f"Downloaded model to {cached}")
                # invoke callback with local path
                if callback:
                    try:
                        await callback(cached)
                    except Exception as e:
                        logger.exception(f"Callback failed after download for {model_url}: {e}")
                break
            except Exception as e:
                logger.warning(f"Download attempt {attempts} failed for {model_url}: {e}")
                await asyncio.sleep(backoff)
                backoff *= 2

        _tasks.pop(key, None)

    loop = asyncio.get_event_loop()
    task = loop.create_task(_runner())
    _tasks[key] = task
    return task

async def background_verify_download(model_path: str, attempt_limit: int = 5, delay: int = 5, callback=None):
    """Backgroundly verify remote model availability and attempt to call callback when ready.
    callback should be a coroutine taking (model_path)
    """
    key = f"verify:{model_path}"
    if key in _tasks:
        return _tasks[key]

    async def _runner():
        attempts = 0
        backoff = delay
        while attempts < attempt_limit:
            attempts += 1
            ok = await _head_check(model_path)
            if ok:
                logger.info(f"Background verify: model reachable: {model_path}")
                if callback:
                    try:
                        await callback(model_path)
                    except Exception as e:
                        logger.exception(f"Callback failed for {model_path}: {e}")
                break
            else:
                logger.info(f"Background verify: attempt {attempts} failed for {model_path}, retrying in {backoff}s")
                await asyncio.sleep(backoff)
                backoff *= 2
        # cleanup
        _tasks.pop(key, None)

    loop = asyncio.get_event_loop()
    task = loop.create_task(_runner())
    _tasks[key] = task
    return task
