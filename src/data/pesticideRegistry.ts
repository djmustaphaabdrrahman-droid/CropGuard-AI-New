import type { PesticideProduct } from "../models/DecisionSupport";

/**
 * STARTER LIST, NOT VERIFIED.
 * The four trade names come from a university thesis on durum-wheat fungicide
 * programmes in Algeria (Univ. Guelma, ecology dissertation) that lists them as
 * homologated there. Active ingredients and concentrations are the usual
 * manufacturer compositions and must be checked against the Algerian label and
 * the INPV homologation index. Doses are deliberately left empty: the app shows
 * a dose only for a product whose `verified` flag a person has set to true
 * after entering the label values.
 */
export const STARTER_REGISTRY: readonly PesticideProduct[] = [
  {
    productId: "opus",
    commercialName: "OPUS",
    formulation: "SC",
    actives: [
      {
        name: "epoxiconazole",
        concentration: 125,
        unit: "g/l",
        fracGroup: "3",
      },
    ],
    crops: ["durum_wheat", "bread_wheat", "barley"],
    targets: ["septoria", "yellow_rust", "brown_rust", "powdery_mildew"],
    verified: false,
    notes: "Composition to confirm on the Algerian label.",
  },
  {
    productId: "prosaro",
    commercialName: "PROSARO",
    formulation: "EC",
    actives: [
      {
        name: "prothioconazole",
        concentration: 125,
        unit: "g/l",
        fracGroup: "3",
      },
      { name: "tebuconazole", concentration: 125, unit: "g/l", fracGroup: "3" },
    ],
    crops: ["durum_wheat", "bread_wheat", "barley"],
    targets: ["septoria", "yellow_rust", "brown_rust", "fusarium_head_blight"],
    verified: false,
    notes: "Composition to confirm on the Algerian label.",
  },
  {
    productId: "artea",
    commercialName: "ARTEA",
    formulation: "EC",
    actives: [
      {
        name: "propiconazole",
        concentration: 250,
        unit: "g/l",
        fracGroup: "3",
      },
      { name: "cyproconazole", concentration: 80, unit: "g/l", fracGroup: "3" },
    ],
    crops: ["durum_wheat", "bread_wheat", "barley"],
    targets: ["septoria", "yellow_rust", "brown_rust", "powdery_mildew"],
    verified: false,
    notes: "Composition to confirm on the Algerian label.",
  },
  {
    productId: "falcon",
    commercialName: "FALCON",
    formulation: "EC",
    actives: [
      { name: "tebuconazole", concentration: 167, unit: "g/l", fracGroup: "3" },
      { name: "triadimenol", concentration: 43, unit: "g/l", fracGroup: "3" },
      { name: "spiroxamine", concentration: 250, unit: "g/l", fracGroup: "5" },
    ],
    crops: ["durum_wheat", "bread_wheat", "barley"],
    targets: ["powdery_mildew", "yellow_rust", "brown_rust"],
    verified: false,
    notes: "Composition to confirm on the Algerian label.",
  },
];
