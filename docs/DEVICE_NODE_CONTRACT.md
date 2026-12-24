# Sensor-node data contract (`cropguard-node-v1`)

One capture = one folder produced by the node and imported by the app
(Acquisition screen, "Import a sensor-node capture"):

```
cap-<id>/
  payload.json
  frames/rgb_<id>.jpg
  frames/thermal_<id>.png     (optional)
```

## payload.json

| Field                              | Required     | Notes                                                                                                                                                                                                                         |
| ---------------------------------- | ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `schemaVersion`                    | yes          | exactly `cropguard-node-v1`                                                                                                                                                                                                   |
| `nodeId`, `sessionId`, `captureId` | yes          | non-empty, no leading/trailing spaces                                                                                                                                                                                         |
| `capturedAt`                       | yes          | ISO 8601                                                                                                                                                                                                                      |
| `pivotAngleDegrees`                | no           | `[0, 360)`, relative to the pivot, not GPS                                                                                                                                                                                    |
| `sectorResolution` + `sectorId`    | no, together | `8` or `16`; id such as `sector-02`                                                                                                                                                                                           |
| `illumination`                     | no           | `daylight`, `night_led`, `night_ir`, `unknown`                                                                                                                                                                                |
| `frames.rgb` / `frames.thermal`    | at least one | `{file, timestamp, width?, height?, format?}`; `file` is a relative path inside the folder (no `..`, no leading `/`). Thermal may add `thermal: {unit?, representation?, calibration?, emissivity?}` (declared, not verified) |
| `telemetry`                        | no           | numeric values only: `airTemperatureC`, `relativeHumidityPct`, `ambientLux`, `batteryVolts`, `enclosureTemperatureC`                                                                                                          |

## What the platform does with it

1. `validateNodePayload` checks structure only.
2. The importer opens each image file and confirms it is non-empty and decodable. Only those frames become `validityStatus: "valid"`; the rest stay `unassessed` and the draft is blocked by the standard assembly rules.
3. `ingestNodePayload` builds an event and image inputs with `provenance: "real_sensor"` and sends them through `assembleDraftSample`. The dataset and sample provenance is `real`.
4. The imported capture payload, selected image files, and telemetry are stored locally in browser IndexedDB. These retained files and telemetry remain separate from the acquisition dataset measurements.
5. The result is a draft. Finalization is not assessed.

## Known limits

- The data model accepts only RGB and thermal image frames in an experiment. Multispectral bands, light, GNSS and environment readings are not part of the sample. Telemetry is retained with the imported capture but is not stored as a dataset measurement.
- "Valid" means file integrity. Image quality, focus, exposure, synchronization between cameras, thermal calibration and spatial association are not assessed.
- Acquisition records, imported captures and field reports are persisted locally in browser IndexedDB. This storage is device/browser scoped, is not encrypted or synchronized, and may be removed when browser site data is cleared. A single JSON backup can include the stored image bytes.
- Importing the same `captureId` twice is rejected by the assembly as a duplicate.

## Node program

`device/node_capture.py` writes this bundle. It uses `picamera2` or OpenCV if installed, or wraps existing files with `--rgb-file` / `--thermal-file` for testing without hardware.
