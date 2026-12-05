# CropGuard AI Project Specification

## 1. Project Purpose

CropGuard AI is an intelligent sensor-monitoring and AI-based decision-support system that integrates with existing center-pivot irrigation/spraying machines for cereal field operations. The system provides targeted spraying recommendations while maintaining comprehensive safety protocols.

## 2. Scientific Rules (Non-Negotiable)

### 2.1 Pest Species Agnosticism
- **MUST NOT** select or assume any target pest species
- System design must accommodate all potential pest types
- Pest selection occurs only when required for specific experiments
- Model training/parameters can adapt to multiple species

### 2.2 Pivot Integration
- System integrates **into** the existing pivot
- System does **not** replace or redesign the pivot
- All functionality operates as an overlay decision-support layer
- Physical integration points must be non-invasive to existing controls

### 2.3 System State Distinction
The following must remain clearly separated:
1. **Synthetic simulation**: Generated data, not field observations
2. **Rule-based decision support**: Deterministic algorithms
3. **Future trained AI**: Model predictions with confidence metrics
4. **Physical hardware**: Actual machinery operations

### 2.4 Data Integrity
> **CRITICAL**: Missing or invalid sensor data means **uncertainty**, never pest absence.
- Invalid/missing data triggers uncertainty alerts, not default assumptions
- Decision confidence degrades proportionally with data quality
- Safety margins expand when data quality degrades

### 2.5 Chemical Treatment Scope
> **STRICT PROHIBITION**: No real chemical application, pesticide injection, or chemical dosage control during Phase 0-8.
- Chemical volume calculations are for simulation only
- All spraying recommendations are decision-support overlays, not physical control signals
- Chemical budget tracking is informational, not operational

### 2.6 Physical Operation Prohibition
> **STRICT PROHIBITION**: No real pesticide injection, pump control, PLC control, or physical machine operation in Phase 0-8.
- All spraying is simulated in software only
- Pump controls are for simulation only
- PLC interfaces are read-only or simulation-only during development
- Physical operation requires separate validation outside this project scope

## 3. Safety Constraints

### 3.1 Human Safety
- Environmental monitoring requirements (wind, rain, temperature)
- Personnel presence detection requirements
- Emergency stop simulation in software
- Clear operational boundaries documentation

### 3.2 Environmental Safety
- Chemical buffer zones around sensitive areas
- Precipitation and wind condition integration
- Drift minimization calculations
- Chemical compatibility checks

### 3.3 Machine Safety
- Sector overlap prevention algorithms
- Pivot radius boundary enforcement
- Operational speed limits
- Hardware failure simulation modes

## 4. User Experience Requirements

### 4.1 Language Support
- **Default**: Arabic (RTL layout)
- **Supported**: English (LTR layout)
- UI must accommodate both without visual degradation
- Text elements must adapt to reading direction

### 4.2 Agricultural User Focus
- Simple, task-oriented interface
- Minimal technical jargon
- Clear visual status indicators
- Large touch targets for field use

### 4.3 Data Visualization
- Real-time sensor status
- Sector-by-sector field view
- Decision confidence indicators
- Safety status alerts

## 5. Data Requirements

### 5.1 Sensor Data
- Moisture sensors (soil and canopy)
- Pest detection sensors (acoustic, optical, multispectral)
- Weather station integration (wind, rain, temperature)
- GPS/pivot positioning sensors

### 5.2 Synthetic Data Labeling
- All generated data must be explicitly labeled as synthetic
- Simulation parameters documented for reproducibility
- Data source metadata preserved
- Clear distinction between simulated and empirical data

## 6. Technology Stack

| Layer | Technology | Rationale |
|-------|------------|-----------|
| Build | Vite | Fast HMR, modern tooling |
| Framework | React | Component model, ecosystem |
| Language | TypeScript | Type safety, maintainability |
| Styling | Tailwind CSS | Rapid UI development |
| Testing | Vitest | Jest-compatible, fast |
| Mobile | Capacitor (Phase 8) | WebView to native bridge |
| Database | SQLite (local) | Offline-first, embedded |
| Persistence | IndexedDB | Browser storage for configs |
| Auth | JWT tokens (Phase 7) | Token-based authentication |

## 7. Phase Boundaries

### Phase 0: Documentation (COMPLETE)
- This document
- Architecture specification
- Roadmap and milestones
- Testing strategy
- Scientific validation plan

### Phase 1: Application Skeleton
- Vite + React + TypeScript project structure
- Tailwind CSS setup
- Arabic/English i18n framework
- Basic routing and layout
- Testing infrastructure

### Phase 2: Pivot Geometry Engine
- Sector calculation algorithms
- Geometric primitives
- Boundary detection
- Sector assignment logic

### Phase 3: Sensor Simulation
- Mock sensor data generation
- Data quality injection framework
- Pest observation simulation
- Weather condition simulation

### Phase 4: Decision Support
- Rule-based recommendation engine
- Confidence calculation
- Explainability layer
- Safety interlock integration

### Phase 5: Spraying System
- Targeted spraying simulation
- Coverage calculation
- Safety interlocks
- Chemical budget tracking

### Phase 6: Scientific Experiments
- E1: Geometry and sector assignment validation
- E2: Sensor data quality and consistency
- E3: Decision-support consistency and explainability
- E4: Targeted spraying simulation, coverage, and safety

### Phase 7: Data & Security
- Database schema and migrations
- Authentication system
- Secure storage implementation
- Audit logging

### Phase 8: Analytics & Mobile
- Data visualization dashboards
- Android app packaging
- Field deployment utilities
- Report generation

## 8. Success Criteria

### 8.1 Software Requirements
- All phases pass defined acceptance criteria
- 80%+ test coverage on core logic
- No critical security vulnerabilities
- RTL layout fully functional

### 8.2 Scientific Requirements
- Experiments reproducibility documented
- Statistical significance targets defined
- Peer-review ready experiment design
- Clear validation criteria established

### 8.3 Field Validation (Proposed)
> **IMPORTANT**: Field validation criteria remain proposed until real experiments are performed.
- Pilot field testing protocol
- Comparison against manual spraying
- Pest control effectiveness measurement
- Cost-benefit analysis framework