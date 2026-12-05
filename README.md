# CropGuard AI

**Intelligent Sensor-Monitoring and AI-Based Decision-Support System for Center-Pivot Irrigation/Spraying Machines**

## Project Overview

CropGuard AI is a decision-support system designed for integration with existing center-pivot irrigation/spraying machines in cereal fields. The system provides AI-powered guidance for targeted spraying operations while maintaining full safety interlocks and simulation capabilities.

## Key Principles

- **No pest species pre-selection**: The system is designed to handle multiple pest types without assuming any specific target.
- **Integration, not replacement**: Designed to integrate with existing pivot machinery without requiring redesign.
- **Clear system distinctions**: Synthetic simulation, rule-based decision support, future trained AI, and physical hardware are explicitly separated.
- **Data integrity**: Missing or invalid sensor data indicates uncertainty, not pest absence.

## Scope and Exclusions

This Phase 0 documentation focuses on planning and specification only. The project does not include:

- Real pesticide injection or pump control
- Physical PLC-controlled machine operation
- Claimed detection accuracy or field effectiveness
- Validated pesticide savings

## Technology Direction

- **Frontend**: React, TypeScript, Vite, Tailwind CSS
- **Testing**: Vitest
- **Mobile**: Capacitor (Phase 8)
- **RTL Support**: Arabic (default) with English support

## Phases

| Phase | Focus |
|-------|-------|
| 0 | Documentation |
| 1 | Application skeleton |
| 2 | Pivot geometry and sector engine |
| 3 | Sensor simulation and pest observations |
| 4 | Explainable decision support |
| 5 | Targeted spraying simulation and safety interlocks |
| 6 | Scientific experiments E1–E4 |
| 7 | Database, authentication, persistence, and security |
| 8 | Analytics, reports, and Android preparation |

## Scientific Validation

This project follows rigorous scientific methodology. All experiments (E1-E4) are designed as reproducible studies. Field-validation criteria must remain proposed until real experiments are performed.

## Documentation Structure

- [PROJECT_SPEC.md](docs/PROJECT_SPEC.md) - Detailed project requirements and constraints
- [ARCHITECTURE.md](docs/ARCHITECTURE.md) - System architecture and component design
- [ROADMAP.md](docs/ROADMAP.md) - Detailed phase breakdown and deliverables
- [TESTING_STRATEGY.md](docs/TESTING_STRATEGY.md) - Testing approach and acceptance criteria
- [SCIENTIFIC_VALIDATION_PLAN.md](docs/SCIENTIFIC_VALIDATION_PLAN.md) - Experiment design and validation criteria

## Getting Started

### Prerequisites

- Node.js 18+ or equivalent runtime
- Git (for source control, Phase 1+)

### Installation (Phase 1)

```bash
npm install
npm run dev
```

### Development

```bash
npm run build    # Production build
npm run test     # Run tests
npm run lint     # Linting
```

## Safety and Compliance

This system includes comprehensive safety interlocks. No real-world machine will operate without proper safety validation. Environmental and human safety are essential constraints throughout all phases.

## Contributing

All development follows the documented architecture and scientific validation plans. Each phase must pass its acceptance criteria before proceeding.