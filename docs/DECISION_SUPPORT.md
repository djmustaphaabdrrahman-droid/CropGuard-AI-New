# Treatment decision support

`DecisionSupportPanel` (Acquisition screen) turns a field report into a structured aid for the agronomist.

## What it is

A transparent rule-based engine (`src/services/decisionSupportService.ts`). It is not a trained model: there is no field dataset to train one, and no accuracy is claimed.

1. Validates the report (crop, disease, Zadoks stage, incidence, severity, humidity, last treatment, area).
2. Compares it with a threshold per disease and a growth-stage window. Result: no action, monitor, or treatment may be justified.
3. When treatment may be justified, lists registry products for that crop and disease: name, formulation, active ingredients with concentration (g/l) and FRAC group.
4. Shows the label dose, and the total product for the field area, only for products with `verified: true`.
5. Warns about: placeholder thresholds, same FRAC group as the last spray, no alternation possible, recent treatment, growth stage beyond the label, no registered product.

The final decision always stays with the agronomist (`requiresAgronomistConfirmation` is always true).

## Data you must supply

- **Thresholds**: `PLACEHOLDER_THRESHOLDS` are indicative values, not from a validated source. Replace them with the values of the local extension service.
- **Registry**: `src/data/pesticideRegistry.ts` is a starter list of four fungicides (OPUS, PROSARO, ARTEA, FALCON) taken from an Algerian university thesis. Compositions are usual manufacturer values and are unverified; doses are empty. Check each against the Algerian label and the INPV homologation index, then load a JSON file with the panel's "Load registry file" button.

## Registry file format

```json
[{
  "productId": "opus",
  "commercialName": "OPUS",
  "homologationNumber": "…",
  "formulation": "SC",
  "actives": [{ "name": "epoxiconazole", "concentration": 125, "unit": "g/l", "fracGroup": "3" }],
  "crops": ["durum_wheat", "bread_wheat"],
  "targets": ["septoria", "yellow_rust"],
  "label": { "doseValue": 0, "doseUnit": "l/ha", "preHarvestIntervalDays": 0, "latestGrowthStage": 0 },
  "verified": true,
  "verifiedBy": "name of the engineer",
  "verifiedAgainst": "label / INPV index, date"
}]
```

`doseValue` and the other numbers above are placeholders for you to fill from the label. A product with `verified: true` and no label dose or checker is rejected.

## Not included

Insecticides and pests (aphids), weed control, tank-mix rules, spray volume, protective equipment, an LLM-written narrative, persistence of reports.
