import { describe, expect, it } from "vitest";
import { validateMultimodalDataset } from "../models/MultimodalDataset";
import { validateSensorInput } from "../models/SensorInput";
import { validateSampleInputSet } from "../models/SampleInputSet";
import { demoScenario } from "./demoScenario";

describe("isolated synthetic showcase scenario", () => {
  it("uses explicit synthetic provenance and resolves its draft references without finalizing", () => {
    const { records } = demoScenario;
    expect(
      records.acquisitionEvents.every(
        (event) => event.provenance === "synthetic",
      ),
    ).toBe(true);
    expect(
      records.sensorInputs.every((input) => input.provenance === "synthetic"),
    ).toBe(true);
    expect(
      records.datasets.every((dataset) => dataset.provenance === "synthetic"),
    ).toBe(true);
    expect(
      records.datasets.every(
        (dataset) => validateMultimodalDataset(dataset).isValid,
      ),
    ).toBe(true);
    expect(
      records.sampleInputSets.every(
        (inputSet) => validateSampleInputSet(inputSet).isValid,
      ),
    ).toBe(true);
    expect(records.referenceReports).toHaveLength(1);
    expect(records.referenceReports[0]?.finalizationEligibility).toBe(
      "not_assessed",
    );
    const eventsById = new Map(
      records.acquisitionEvents.map((event) => [event.eventId, event]),
    );
    const inputsById = new Map(
      records.sensorInputs.map((input) => [input.inputId, input]),
    );
    for (const association of records.acquisitionEventInputs) {
      expect(eventsById.get(association.eventId)?.sectorId).toBe(
        inputsById.get(association.inputId)?.sectorId,
      );
    }
  });

  it("keeps image frames separate from scalar thermal samples and supplies no measurements", () => {
    const thermalInputs = demoScenario.records.sensorInputs.filter(
      (input) => input.modality === "thermal",
    );
    const thermalFrame = thermalInputs.find(
      (input) => input.inputKind === "image_frame",
    );
    const thermalSample = thermalInputs.find(
      (input) => input.inputKind === "sensor_sample",
    );

    expect(thermalFrame?.inputKind).toBe("image_frame");
    expect(
      thermalFrame?.inputKind === "image_frame" &&
        thermalFrame.thermalRepresentation,
    ).toBe("visualized");
    expect(
      thermalFrame?.inputKind === "image_frame" &&
        thermalFrame.calibrationStatus,
    ).toBe("unknown");
    expect(thermalSample?.inputKind).toBe("sensor_sample");
    expect(thermalSample?.availabilityStatus).toBe("unavailable");
    expect(thermalInputs.every((input) => !("value" in input))).toBe(true);
    expect(
      thermalInputs.every(
        (input) =>
          validateSensorInput(input, input.sectorId === "sector-11" ? 16 : 8)
            .isValid,
      ),
    ).toBe(true);
  });

  it("shows candidate localization only, without classifying candidates or inventing evaluation metrics", () => {
    const detection = demoScenario.detectionRuns[0]?.detectionResult;
    expect(
      demoScenario.detectionRuns.every(
        (run) => run.input.provenance === "synthetic",
      ),
    ).toBe(true);
    expect(detection?.executionStatus).toBe("completed");
    expect(
      detection?.executionStatus === "completed" ? detection.candidates : [],
    ).toHaveLength(2);
    expect(
      detection?.executionStatus === "completed"
        ? detection.classifications
        : undefined,
    ).toBeUndefined();
    expect(demoScenario.detectionRuns[0]?.modelMetadata).toBeUndefined();
    expect("modelEvaluations" in demoScenario).toBe(false);
    expect("detectionMetrics" in demoScenario).toBe(false);
  });
});
