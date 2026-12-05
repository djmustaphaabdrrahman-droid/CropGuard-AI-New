# Preliminary cereal insect catalog for Algeria

## 1. Purpose and scope

This is a preliminary, evidence-led catalog for CropGuard AI. It records
insects reported from or associated with Algerian cereal settings and makes
crop-specific evidence gaps visible. Durum wheat, bread wheat, and barley are
included from the outset with equal priority; this catalog does not select a
final target pest.

A specimen captured in a cereal field is evidence of occurrence in that
sampling context. It is not, by itself, proof that the insect fed on the
sampled crop, caused economic damage, or is an economically important pest of
each crop in the field. The cited study abstracts and repository records do
not provide species-by-crop damage or yield-loss evidence for the entries
below. Therefore, no entry is presented here as a confirmed economically
important pest of a particular Algerian crop.

The CropGuard AI platform remains a software foundation: no physical sensors
are connected, and no model has been trained or validated for these taxa.
Detection, taxonomic identification, counting, spatial localization, and
management decisions are separate tasks. Thermal signals alone cannot
establish insect identity.

## 2. Included crops

| Crop | Botanical name |
|---|---|
| Durum wheat | *Triticum durum* |
| Bread wheat | *Triticum aestivum* |
| Barley | *Hordeum vulgare* |

## 3. Evidence-status definitions

The status applies to the **specific taxon–crop association**, not to the
existence of a species or to its economic importance.

| Status | Meaning |
|---|---|
| `documented_in_Algerian_study` | A verified Algerian study explicitly reports the taxon associated with that crop. This does not establish economic damage. |
| `reported_in_regional_reference` | A verified regional reference explicitly reports the taxon–crop association. The reference must identify the taxon and crop; a general cereal-pest guide title is not sufficient. |
| `association_requires_verification` | A verified source records the taxon in a broader cereal or mixed-crop context, but does not establish its association with this specific crop. |
| `not_established` | No verified source used here establishes this specific taxon–crop association. This is not evidence that the association is absent. |

“Documented” below means a field/community association reported in the cited
source, not a confirmed economically important pest. A crop community survey
can include incidental visitors, natural enemies, or taxa whose crop impact
was not measured.

## 4. Preliminary catalog

Crop columns contain one evidence status for each taxon–crop association.
Common names are included only where a standard English name is reasonably
established; Arabic common names were not verified in the sources consulted.
“Not reported” in the plant-part/damage column means the accessible cited
source record or abstract did not report that information, not that damage is
absent.

| Common name (English; Arabic) | Scientific name | Taxonomic group | Record and economic-status interpretation | Durum wheat | Bread wheat | Barley | Plant part or damage explicitly reported | RGB detectability | Thermal detectability | Source |
|---|---|---|---|---|---|---|---|---|---|---|
| Hessian fly; Arabic name not verified | *Mayetiola destructor* | Diptera: Cecidomyiidae | Among the dominant taxa captured in the Ziban cereal study. The accessible abstract does not assign its captures to wheat versus barley, or identify the wheat type. Capture does not confirm economic damage. | `association_requires_verification` | `association_requires_verification` | `association_requires_verification` | Not reported in the accessible abstract. | Untested for CropGuard AI; no species-specific validation established here. | Untested for CropGuard AI; thermal signal alone cannot identify the insect. | [1] |
| Corn leaf aphid; Arabic name not verified | *Rhopalosiphum maidis* | Hemiptera: Aphididae (the Ziban abstract uses “Homoptera”) | Among the dominant taxa captured in the Ziban cereal study; crop-level allocation is not available in its accessible abstract. Economic impact on either sampled crop is not established by capture counts alone. | `association_requires_verification` | `association_requires_verification` | `association_requires_verification` | Not reported in the accessible abstract. | Untested for CropGuard AI; no species-specific validation established here. | Untested for CropGuard AI; thermal signal alone cannot identify the insect. | [1] |
| Cereal leaf beetle; Arabic name not verified | *Oulema melanopus* | Coleoptera: Chrysomelidae | Among the dominant taxa captured in the Ziban cereal study; the abstract does not resolve its crop association. Economic damage was not established by the reported capture total. | `association_requires_verification` | `association_requires_verification` | `association_requires_verification` | Not reported in the accessible abstract. | Untested for CropGuard AI; no species-specific validation established here. | Untested for CropGuard AI; thermal signal alone cannot identify the insect. | [1] |
| Bird cherry-oat aphid; Arabic name not verified | *Rhopalosiphum padi* | Hemiptera: Aphididae | Reported among the common/dominant insects associated with durum wheat at the two northern Algerian study sites. A separate El Ménéa survey also names it in a broad cereal survey without assigning each record to a crop. Neither source, as reviewed here, confirms species-specific economic damage. | `documented_in_Algerian_study` | `not_established` | `not_established` | Not reported in the accessible abstracts. | Untested for CropGuard AI; no species-specific validation established here. | Untested for CropGuard AI; thermal signal alone cannot identify the insect. | [2], [3] |
| No species-level common name verified | *Aeolothrips fasciatus* | Thysanoptera | Listed among the common/dominant insects associated with durum wheat in the northern Algerian study. Its listing in an insect community is not, by itself, confirmation that it is a damaging pest. | `documented_in_Algerian_study` | `not_established` | `not_established` | Not reported in the accessible abstract. | Untested for CropGuard AI; no species-specific validation established here. | Untested for CropGuard AI; thermal signal alone cannot identify the insect. | [2] |
| Cereal thrips (English common name not verified as species-specific); Arabic name not verified | *Limothrips cerealium* | Thysanoptera | Listed among the common/dominant insects associated with durum wheat in the northern Algerian study; species-specific economic damage is not established here. | `documented_in_Algerian_study` | `not_established` | `not_established` | Not reported in the accessible abstract. | Untested for CropGuard AI; no species-specific validation established here. | Untested for CropGuard AI; thermal signal alone cannot identify the insect. | [2] |
| Thrips; Arabic name not verified | *Haplothrips tritici* | Thysanoptera | Listed among the common/dominant insects associated with durum wheat in the northern Algerian study; species-specific economic damage is not established here. | `documented_in_Algerian_study` | `not_established` | `not_established` | Not reported in the accessible abstract. | Untested for CropGuard AI; no species-specific validation established here. | Untested for CropGuard AI; thermal signal alone cannot identify the insect. | [2] |
| No common name verified | *Melanthrips pallidior* | Thysanoptera | Listed among the common/dominant insects associated with durum wheat in the northern Algerian study; species-specific economic damage is not established here. | `documented_in_Algerian_study` | `not_established` | `not_established` | Not reported in the accessible abstract. | Untested for CropGuard AI; no species-specific validation established here. | Untested for CropGuard AI; thermal signal alone cannot identify the insect. | [2] |
| No common name verified | *Hydrellia griseola* | Diptera | Listed among the common/dominant insects associated with durum wheat in the northern Algerian study. Its presence does not independently confirm a damaging role on durum wheat. | `documented_in_Algerian_study` | `not_established` | `not_established` | Not reported in the accessible abstract. | Untested for CropGuard AI; no species-specific validation established here. | Untested for CropGuard AI; thermal signal alone cannot identify the insect. | [2] |
| American serpentine leafminer; Arabic name not verified | *Liriomyza trifolii* | Diptera | Listed among the common/dominant insects associated with durum wheat in the northern Algerian study. The accessible abstract does not establish species-specific economic damage on wheat. | `documented_in_Algerian_study` | `not_established` | `not_established` | Not reported in the accessible abstract. | Untested for CropGuard AI; no species-specific validation established here. | Untested for CropGuard AI; thermal signal alone cannot identify the insect. | [2] |
| European corn borer; Arabic name not verified | *Ostrinia nubilalis* | Lepidoptera | Named in the El Ménéa survey’s list of insects reported from the regional cereal context. The survey page says durum wheat dominates local cereal farming but does not assign this species to a particular crop. Economic importance for each crop remains unconfirmed. | `association_requires_verification` | `not_established` | `not_established` | Not reported in the repository abstract. | Untested for CropGuard AI; no species-specific validation established here. | Untested for CropGuard AI; thermal signal alone cannot identify the insect. | [3] |
| Rush veneer moth; Arabic name not verified | *Nomophila noctuella* | Lepidoptera | Named in the El Ménéa survey’s list of insects reported from the regional cereal context. A species-specific crop association and economic impact are not established by the accessible survey record. | `association_requires_verification` | `not_established` | `not_established` | Not reported in the repository abstract. | Untested for CropGuard AI; no species-specific validation established here. | Untested for CropGuard AI; thermal signal alone cannot identify the insect. | [3] |

### Reading the mixed-cereal records

The Ziban study reports wheat and barley fields and lists *M. destructor*,
*R. maidis*, and *O. melanopus* among the most numerous taxa across its cereal
sampling. The accessible abstract does not say which crop each species was
collected from, nor does it distinguish durum from bread wheat. Consequently,
the three species are documented as occurring in the study’s cereal sampling,
but each crop-specific association remains `association_requires_verification`.
This does **not** assert that each species affects all three crops.

Nomenclature note: the Ziban study reports the spelling *Oulema melanopa*;
this catalog uses *Oulema melanopus* as the accepted name according to the
[GBIF taxonomic match](https://api.gbif.org/v1/species/match?name=Oulema%20melanopa).

The northern Algerian study is explicitly about durum wheat and reports seven
common/dominant species in that crop community, including four named
Thysanoptera. Its results support a durum-wheat association for those records;
they do not establish bread-wheat or barley associations. The study’s framing
as insect pests is not treated here as proof of species-specific economic
damage.

The El Ménéa record reports *R. padi*, *O. nubilalis*, and *N. noctuella* in a
survey of regional cereal pests. The repository abstract also says durum wheat
dominates cereal farming there, but it does not attach each species record to
one crop. The survey mentions locusts and “white worms” without species-level
identification in the abstract; they are not promoted to species entries.

## 5. Crop associations that remain unresolved

- **Durum versus bread wheat in Ziban:** the 2024 abstract says “wheat” and
  barley but does not identify the wheat type or provide species-by-crop
  records. Do not treat its wheat captures as confirmed for both wheat
  species.
- **Species-level assignment in mixed cereal sampling:** the accessible
  Ziban abstract does not allocate the three named dominant taxa to wheat or
  barley plots. Crop-specific association needs the full study tables or
  author/agronomist confirmation.
- **Bread wheat and barley for the northern durum-wheat taxa:** the 2025
  study documents a durum-wheat community; it does not establish transfer of
  those associations to bread wheat or barley.
- **El Ménéa species-to-crop links:** the survey is cereal-wide and the
  repository abstract does not report species-level host crop assignments.
- The regional ICARDA guide is a verified wheat-and-barley field-guide record,
  but its species-specific entries were not text-verified for this catalog.
  No `reported_in_regional_reference` status is assigned on the title alone.

## 6. Scientific limitations and open questions

1. The sources use different sampling designs and reporting levels, including
   field trapping, insect-community surveys, and a farmer survey. Their records
   are not directly comparable as abundance, crop damage, or economic
   importance.
2. Presence in a field, presence on a plant, crop association, feeding damage,
   economic importance, and pest status are distinct claims. The accessible
   records do not establish all of these for each candidate.
3. “Not established” means not established in the verified sources used here;
   it does not mean a species is absent from that crop or region.
4. No listed species has validated RGB or thermal detectability in CropGuard
   AI. No species-identification, counting, or georeferenced detection
   performance is claimed.
5. Thermal measurements alone cannot identify a species. Any future imaging
   work would require independently established ground truth, representative
   imagery, and separate validation of detection, classification, counting,
   and spatial localization.
6. This catalog does not recommend treatment, pesticide use, or machine
   control, and makes no field-validation or pesticide-savings claim.

## 7. References and source verification

1. **Bakroune, Nourelhouda; Ouamane, Abdelmoneim Tarek; Boultif, Meriem;
   Bettiche, Farida; Torki, Somia.** 2024. “The Diversity of cereal pests
   (wheat and barley) grown in arid climate in Ziban region (provence of
   Biskra- southeastern Algeria).” *Studia Universitatis Babeș-Bolyai
   Biologia* 69(2): 23–45. DOI:
   [10.24193/subbbiol.2024.2.02](https://doi.org/10.24193/subbbiol.2024.2.02).
   [Publisher article record](https://biogeo.ubbcluj.ro/journal/studia/index.php/studiabio/article/view/186).
   Bibliographic details and abstract verified on the publisher record.
2. **Daghefali, Nesrine; Meamiche Neddaf Hayet; Khedam, Hocine; Chergui,
   Sabrina; Djitli, Yasmina; Chikhi, Wardia; Saharaoui, Lounes; Berrai,
   Hassiba; Daoudi Hacini, Samia.** 2025. “Diversity and Seasonal Dynamics of
   Key Insect Pests Associated with Durum Wheat in Two Contrasting
   Agroecosystems in Northern Algeria.” *Acta Zoologica Bulgarica* 77(4):
   443–456. DOI:
   [10.71424/azb77.4.002932](https://doi.org/10.71424/azb77.4.002932).
   [Publisher article record](https://acta-zoologica-bulgarica.eu/002932-2/).
   Bibliographic details and abstract verified on the publisher record.
3. **Mosbah, Djinane; Zehar, Fariha.** 2024. *Enquête Sur Les Ravageurs Et
   Les Maladies Des Céréales Dans La Région D’El- Meniaa.* University of
   Ghardaia repository record, collection “Mémoires de Master.”
   [Repository item](https://dspace.univ-ghardaia.edu.dz/items/2ae504b8-534d-4d21-821b-e7475146f845).
   Authors, title, year, collection, and abstract verified on the repository
   item page. The page’s formal citation fields are blank; no additional
   bibliographic details are inferred.
4. **Parker, Bruce L.; El Bouhssini, Mustapha; Skinner, Margaret.** 2001.
   *Field guide: Insect pests of wheat and barley in North Africa, West and
   Central Asia.* Aleppo: International Center for Agricultural Research in
   the Dry Areas (ICARDA).
   [ICARDA Handle record](https://hdl.handle.net/20.500.11766/70149).
   The landing-page metadata and citation were verified. The guide is included
   as regional context only; its species-level entries were not used to assign
   crop statuses above.

### Supplied source pending verification

The supplied Blida repository PDF described as an Algerian wheat entomofauna
inventory for soft and hard wheat in Sétif and Algiers could not be retrieved
from the supplied URL during this review (the endpoint returned HTTP 503).
Its bibliographic details and findings are therefore not asserted or used in
the catalog. Recheck the source before assigning associations from it:
[supplied PDF URL](https://di.univ-blida.dz/jspui/bitstream/123456789/22283/1/260%20M.PPV.pdf).

## 8. Questions for supervisor/agronomist confirmation

1. Which locally important insect taxa should be investigated first, and what
   evidence supports their economic importance on each of the three crops?
   This catalog does not choose a final target.
2. In the Ziban study, are the named species linked to particular wheat or
   barley plots in the full tables, and what wheat type(s) were sampled?
3. In the El Ménéa survey, which crop(s) and plant parts were associated with
   *R. padi*, *O. nubilalis*, and *N. noctuella*? What taxa were meant by
   “locusts” and “white worms”?
4. Are the four Thysanoptera in the northern durum-wheat study considered
   damaging pests locally, incidental visitors, or another ecological role?
   What direct damage evidence exists?
5. Which Arabic common names and taxonomic identifications are accepted by
   Algerian agronomists and extension services?
6. What reference-backed annotation criteria and field protocols would be
   needed before any candidate is used for model development or validation?
