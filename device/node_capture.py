#!/usr/bin/env python3
"""CropGuard sensor-node capture (Raspberry Pi class board).

Writes one capture bundle per run, readable by the app's "Import a sensor-node
capture" panel (schema cropguard-node-v1, see docs/DEVICE_NODE_CONTRACT.md):

    <out>/<captureId>/payload.json
    <out>/<captureId>/frames/rgb_<captureId>.jpg
    <out>/<captureId>/frames/thermal_<captureId>.png   (optional)

Works offline. Cameras are optional: with no camera library it can wrap
existing image files (--rgb-file / --thermal-file), which is how to test the
whole chain on a laptop. Nothing here assesses image quality.

Examples
    python3 node_capture.py --out ./captures --node-id node-a --session s1 \
        --angle 45 --sectors 8 --sector-id sector-02 --illumination night_led
    python3 node_capture.py --out ./t --rgb-file leaf.jpg --angle 10   # no camera
"""
from __future__ import annotations

import argparse
import json
import shutil
import sys
from datetime import datetime, timezone
from pathlib import Path

SCHEMA = "cropguard-node-v1"


def now_iso() -> str:
    return datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%S.%f")[:-3] + "Z"


def capture_rgb(dest: Path) -> None:
    """Capture with picamera2 if present, else OpenCV; raise if neither works."""
    try:
        from picamera2 import Picamera2  # type: ignore

        cam = Picamera2()
        cam.configure(cam.create_still_configuration())
        cam.start()
        cam.capture_file(str(dest))
        cam.stop()
        cam.close()
        return
    except ImportError:
        pass
    try:
        import cv2  # type: ignore
    except ImportError as exc:
        raise RuntimeError(
            "no camera library (picamera2 or opencv-python); use --rgb-file"
        ) from exc
    cap = cv2.VideoCapture(0)
    ok, frame = cap.read()
    cap.release()
    if not ok:
        raise RuntimeError("camera returned no frame")
    cv2.imwrite(str(dest), frame)


def read_environment() -> dict:
    """Optional sensors: returns only what could really be read."""
    out: dict = {}
    try:
        import board  # type: ignore
        import adafruit_ahtx0  # type: ignore

        sensor = adafruit_ahtx0.AHTx0(board.I2C())
        out["airTemperatureC"] = round(float(sensor.temperature), 2)
        out["relativeHumidityPct"] = round(float(sensor.relative_humidity), 1)
    except Exception:  # sensor absent or library missing: leave fields out
        pass
    return out


def image_size(path: Path) -> tuple[int, int] | None:
    try:
        from PIL import Image  # type: ignore

        with Image.open(path) as im:
            return im.size
    except Exception:
        return None


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--out", required=True, type=Path)
    ap.add_argument("--node-id", default="node-a")
    ap.add_argument("--session", default=datetime.now(timezone.utc).strftime("session-%Y%m%d"))
    ap.add_argument("--angle", type=float, help="pivot angle in degrees [0,360)")
    ap.add_argument("--sectors", type=int, choices=(8, 16))
    ap.add_argument("--sector-id", help='for example "sector-02"')
    ap.add_argument("--illumination", choices=("daylight", "night_led", "night_ir", "unknown"), default="unknown")
    ap.add_argument("--rgb-file", type=Path, help="use an existing image instead of the camera")
    ap.add_argument("--thermal-file", type=Path, help="existing thermal image (PNG) to include")
    args = ap.parse_args()

    if (args.sectors is None) != (args.sector_id is None):
        ap.error("--sectors and --sector-id must be given together")
    if args.angle is not None and not (0 <= args.angle < 360):
        ap.error("--angle must be in [0, 360)")

    captured_at = now_iso()
    capture_id = "cap-" + datetime.now(timezone.utc).strftime("%Y%m%dT%H%M%S%f")[:-3]
    bundle = args.out / capture_id
    frames_dir = bundle / "frames"
    frames_dir.mkdir(parents=True)

    rgb_rel = f"frames/rgb_{capture_id}.jpg"
    rgb_path = bundle / rgb_rel
    try:
        if args.rgb_file:
            shutil.copyfile(args.rgb_file, rgb_path)
        else:
            capture_rgb(rgb_path)
    except Exception as exc:
        print(f"RGB capture failed: {exc}", file=sys.stderr)
        return 1
    frame_time = now_iso()
    frames: dict = {"rgb": {"file": rgb_rel, "timestamp": frame_time, "format": "jpeg"}}
    size = image_size(rgb_path)
    if size:
        frames["rgb"]["width"], frames["rgb"]["height"] = size

    if args.thermal_file:
        th_rel = f"frames/thermal_{capture_id}.png"
        shutil.copyfile(args.thermal_file, bundle / th_rel)
        frames["thermal"] = {
            "file": th_rel,
            "timestamp": frame_time,
            "format": "png",
            # Declared, not verified: edit if your camera is radiometric/calibrated.
            "thermal": {"representation": "unknown", "calibration": "unknown"},
        }

    payload: dict = {
        "schemaVersion": SCHEMA,
        "nodeId": args.node_id,
        "sessionId": args.session,
        "captureId": capture_id,
        "capturedAt": captured_at,
        "illumination": args.illumination,
        "frames": frames,
    }
    if args.angle is not None:
        payload["pivotAngleDegrees"] = args.angle
    if args.sectors:
        payload["sectorResolution"] = args.sectors
        payload["sectorId"] = args.sector_id
    env = read_environment()
    if env:
        payload["telemetry"] = env

    (bundle / "payload.json").write_text(json.dumps(payload, indent=2) + "\n", encoding="utf-8")
    print(f"bundle written: {bundle}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
