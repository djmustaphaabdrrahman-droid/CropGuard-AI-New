# CropGuard AI Roadmap

## Executive Summary

This roadmap outlines the phased development of CropGuard AI from documentation through full deployment. Each phase builds upon the previous and maintains clear deliverables with acceptance criteria.

---

## Current Status (December 2026)

The checkboxes below were written before implementation and are not maintained one by one. What exists on the `master` branch and in this change:

- Application skeleton: React 19, TypeScript, Vite, Tailwind, i18n (ar/en, RTL), Vitest, Capacitor Android.
- Strict in-memory data model for acquisition events, sensor inputs, sample input sets and draft multimodal datasets, with assembly and validation services.
- Simulated acquisition workspace (provenance `synthetic`).
- Sensor-node ingestion (`cropguard-node-v1`): contract in `docs/DEVICE_NODE_CONTRACT.md`, service, import screen, and `device/node_capture.py`. Provenance `real_sensor`.
- Treatment decision support (rule-based, `docs/DECISION_SUPPORT.md`): thresholds are placeholders and the product registry is an unverified starter list.
- Not done: persistent storage, multispectral and environment data in the model, field data, any model training or scientific validation. No performance result is claimed.

---

## Phase 0: Documentation (COMPLETE ✓)

### Deliverables
- [x] README.md - Project overview
- [x] PROJECT_SPEC.md - Detailed requirements
- [x] ARCHITECTURE.md - System design
- [x] ROADMAP.md - This document
- [x] TESTING_STRATEGY.md - Test plans
- [x] SCIENTIFIC_VALIDATION_PLAN.md - Experiment design

### Acceptance Criteria
- All documents complete and cross-referenced
- No application code created
- All scientific rules from PROJECT_SPEC.md applied

---

## Phase 1: Application Skeleton

### Objectives
Create the foundational project structure with basic UI framework and testing infrastructure.

### Deliverables

#### 1.1 Project Setup
- [ ] Vite + React + TypeScript configuration
- [ ] Tailwind CSS with dark/light mode
- [ ] ESLint + Prettier configuration
- [ ] TypeScript strict mode enabled
- [ ] Vitest testing framework configured

#### 1.2 Internationalization
- [ ] i18n framework (i18next or similar)
- [ ] Arabic translation file (ar.json)
- [ ] English translation file (en.json)
- [ ] RTL layout support implemented
- [ ] Language toggle component

#### 1.3 Routing & Layout
- [ ] React Router v6 configuration
- [ ] Main layout component (RTL-responsive)
- [ ] Header with language selector
- [ ] Footer with version info
- [ ] 404 page

#### 1.4 Component Library
- [ ] Base button component
- [ ] Card component (reusable)
- [ ] Status indicator component
- [ ] Progress meter component
- [ ] Tooltip component

#### 1.5 State Management
- [ ] Zustand store configuration
- [ ] Global state types defined
- [ ] Store persistence strategy
- [ ] DevTools integration (development)

### Acceptance Criteria
- Project builds without errors
- Tests run successfully
- Arabic and English display correctly
- RTL layout functions properly
- Component library documented with Storybook (optional)

### Key Metrics
- Build time: < 5 seconds
- Test coverage: 0% (Phase 1 focuses on setup)
- Lighthouse score: > 90

---

## Phase 2: Pivot Geometry and Sector Engine

### Objectives
Implement the geometric calculations for center-pivot sectorization.

### Deliverables

#### 2.1 Geometry Core
- [ ] `Sector` type definition
- [ ] `Point` and `Bounds` types
- [ ] Sector calculation algorithms
- [ ] Sector boundary validation
- [ ] Sector overlap detection

#### 2.2 Pivot Configuration
- [ ] Pivot center position management
- [ ] Pivot radius configuration
- [ ] Sector count configuration
- [ ] Sector labeling system

#### 2.3 Sector Assignment
- [ ] Sensor-to-sector mapping
- [ ] Sector data aggregation
- [ ] Sector boundary calculations
- [ ] Sector center point calculation

#### 2.4 Geometry Tests
- [ ] Unit tests for sector calculations
- [ ] Integration tests for boundary detection
- [ ] Edge case tests (180° sectors, full circle)

### Acceptance Criteria
E1: Geometry and sector assignment validation
- [ ] Sector calculation accuracy: 100%
- [ ] Boundary detection: All points correctly assigned
- [ ] Overlap detection: Correctly identifies overlapping sectors
- [ ] Performance: 1000 sectors calculated in < 50ms

### Experiment E1 Requirements
- Reproducible sector assignment
- Statistical analysis of sector boundaries
- Edge case documentation

---

## Phase 3: Sensor Simulation and Pest Observations

### Objectives
Create realistic sensor data simulation with configurable pest scenarios.

### Deliverables

#### 3.1 Sensor Types
- [ ] Moisture sensor simulation
- [ ] Pest detection sensor simulation
- [ ] Weather sensor simulation
- [ ] GPS/pivot position sensors

#### 3.2 Data Quality Framework
- [ ] Valid data injection
- [ ] Missing data simulation
- [ ] Invalid data simulation
- [ ] Noisy data simulation

#### 3.3 Pest Observation Models
- [ ] Pest population distribution
- [ ] Pest activity patterns
- [ ] Species-agnostic pest representation
- [ ] Pest detection probability models

#### 3.4 Experiment Configuration
- [ ] Experiment scenario loader
- [ ] Synthetic data seed control
- [ ] Scenario parameterization
- [ ] Data quality scenario presets

### Acceptance Criteria
E2: Sensor data quality and consistency
- [ ] Synthetic data consistently labeled
- [ ] Data quality scenarios reproducible
- [ ] Missing data correctly flagged as uncertainty (not absence)
- [ ] Invalid data rejected or appropriately marked
- [ ] Pest observation independence (no species pre-selection)

### Key Metrics
- Data generation: 1000 readings/second minimum
- Reproducibility: Same seed produces identical data
- Coverage: All sensor types simulated

---

## Phase 4: Explainable Decision Support

### Objectives
Implement decision-making algorithms with clear rationale explanations.

### Deliverables

#### 4.1 Decision Engine
- [ ] Pest pressure calculation
- [ ] Spray recommendation logic
- [ ] Confidence scoring system
- [ ] Safety constraint evaluation

#### 4.2 Explainability Layer
- [ ] Decision rationale generation
- [ ] Confidence breakdown by factor
- [ ] Safety margin documentation
- [ ] Decision audit trail

#### 4.3 User-Friendly Explanations
- [ ] Natural language explanation generator
- [ ] Visual confidence indicators
- [ ] Safety status explanations
- [ ] Data quality impact explanations

#### 4.4 Localization
- [ ] Explanatory text in Arabic (RTL)
- [ ] Explanatory text in English (LTR)
- [ ] Cultural adaptation of agricultural terms

### Acceptance Criteria
E3: Decision-support consistency and explainability
- [ ] Same inputs produce same recommendations
- [ ] Confidence scores correlate with data quality
- [ ] Explanations accurately reflect decision logic
- [ ] RTL explanations display correctly
- [ ] All decision factors traceable

### Key Metrics
- Decision latency: < 100ms
- Explanation accuracy: 100% traceable to factors
- Test coverage: 80%+ on decision logic

---

## Phase 5: Targeted Spraying Simulation and Safety Interlocks

### Objectives
Simulate targeted spraying with comprehensive safety validation.

### Deliverables

#### 5.1 Spraying Simulation
- [ ] Chemical volume calculation
- [ ] Spray zone visualization
- [ ] Drift simulation model
- [ ] Application pattern generation

#### 5.2 Safety Interlocks
- [ ] Wind-based safety check
- [ ] Rain detection interlock
- [ ] Personnel presence detection
- [ ] Chemical buffer zone enforcement
- [ ] Operating boundary limits

#### 5.3 Coverage Analysis
- [ ] Spray coverage calculation
- [ ] Overlap area detection
- [ ] Untreated zone identification
- [ ] Application verification

#### 5.4 Chemical Budget
- [ ] Total chemical calculation
- [ ] Sector-by-sector usage
- [ ] Budget compliance checking
- [ ] Waste minimization

### Acceptance Criteria
E4: Targeted spraying simulation, coverage, and safety
- [ ] Unsafe conditions always prevented (simulated)
- [ ] Coverage calculation: 99%+ accuracy (simulated)
- [ ] Chemical usage matches simulation (simulated)
- [ ] Safety violations logged (simulated)
- [ ] Emergency stop simulation works (simulated)

### Key Metrics
- Safety check latency: < 10ms
- Coverage calculation: < 5ms
- Chemical precision: ±0.1%

---

## Phase 6: Scientific Experiments E1–E4

### Objectives
Execute and document the four scientific experiments for validation.

### Deliverables

#### 6.1 Experiment E1 Results
- [ ] Geometry and sector assignment data
- [ ] Statistical analysis report
- [ ] Boundary accuracy metrics
- [ ] Edge case documentation

#### 6.2 Experiment E2 Results
- [ ] Sensor data quality analysis
- [ ] Consistency metrics across scenarios
- [ ] Data quality impact assessment
- [ ] Missing data handling validation

#### 6.3 Experiment E3 Results
- [ ] Decision consistency analysis
- [ ] Explainability validation
- [ ] Confidence correlation metrics
- [ ] User understanding testing

#### 6.4 Experiment E4 Results
- [ ] Spraying simulation validation
- [ ] Coverage accuracy data
- [ ] Safety interlock effectiveness
- [ ] Chemical optimization analysis

### Acceptance Criteria
- [ ] All experiments reproducible with seeds
- [ ] Statistical significance documented
- [ ] Peer-review ready methodology
- [ ] Clear validation criteria met
- [ ] Limitations clearly stated

---

## Phase 7: Database, Authentication, Persistence, and Security

### Objectives
Implement data persistence, authentication, and security measures.

### Deliverables

#### 7.1 Database Layer
- [ ] SQLite schema design
- [ ] Data models implementation
- [ ] Query optimization
- [ ] Migration system

#### 7.2 Authentication
- [ ] JWT token system
- [ ] Login/logout flows
- [ ] Session management
- [ ] Role-based access

#### 7.3 Persistence
- [ ] Configuration storage
- [ ] Experiment data persistence
- [ ] Historical decisions
- [ ] Sync mechanisms

#### 7.4 Security
- [ ] Input validation
- [ ] XSS protection
- [ ] Data sanitization
- [ ] Security audit

### Acceptance Criteria
- [ ] Secure authentication implemented
- [ ] Data persisted correctly
- [ ] No security vulnerabilities
- [ ] Audit logging functional
- [ ] Backup/recovery works

---

## Phase 8: Analytics, Reports, and Android Preparation

### Objectives
Add analytics visualization and prepare for Android deployment.

### Deliverables

#### 8.1 Analytics Dashboard
- [ ] Data visualization components
- [ ] Experiment result charts
- [ ] Historical performance graphs
- [ ] Export functionality

#### 8.2 Reporting
- [ ] PDF report generator
- [ ] Share functionality
- [ ] Report templates
- [ ] Automated report scheduling

#### 8.3 Mobile Preparation
- [ ] Capacitor integration
- [ ] Android build configuration
- [ ] Mobile UI adaptations
- [ ] Offline capabilities

#### 8.4 Field Deployment
- [ ] Installation guide
- [ ] Deployment scripts
- [ ] Configuration presets
- [ ] User documentation

### Acceptance Criteria
- [ ] Visualizations render correctly
- [ ] Reports generate accurately
- [ ] Android app builds
- [ ] Offline mode functional
- [ ] Ready for field pilot

---

## Dependencies Graph

```
Phase 1 → Phase 2 → Phase 3 → Phase 4 → Phase 5 → Phase 6 → Phase 7 → Phase 8
  ↓         ↓         ↓         ↓         ↓         ↓         ↓         ↓
Skeleton  Geometry  Sensors   Decision  Spraying  Experiments Data     Mobile
                      Pest      Support   Safety    Validation           App
```

---

## Milestones

| Milestone | Target Phase | Expected Outcome |
|-----------|--------------|------------------|
| M1 | Phase 1 | Working skeleton app |
| M2 | Phase 2 | Sector engine validated |
| M3 | Phase 3 | Sensor simulation complete |
| M4 | Phase 4 | Decision engine functional |
| M5 | Phase 5 | Safety system verified |
| M6 | Phase 6 | Experiments documented |
| M7 | Phase 7 | Secure data system |
| M8 | Phase 8 | Mobile app ready |

---

## Risk Management

| Risk | Mitigation | Owner |
|------|------------|-------|
| Hardware integration delay | Mock-first development | Lead Dev |
| Sensor data quality | Simulation scenarios | Data Scientist |
| Safety concerns | Safety-first design | Safety Engineer |
| RTL complexity | Early testing with actual Arabic speakers | UX Lead |
| Experiment validity | Peer review before execution | Project Lead |

---

## Communication Plan

- Weekly phase reviews
- Monthly stakeholder updates
- Experiment documentation reviews
- Safety protocol audits before Phase 5+

---

## Revision History

| Version | Date | Changes | Author |
|---------|------|---------|--------|
| 1.0 | 2026-11-23 | Initial roadmap | Project Lead |