# CropGuard AI Architecture

## 1. System Overview

```
┌─────────────────────────────────────────────────────────────────────┐
│                        CROPDEVIL AI SYSTEM                          │
├─────────────────────────────────────────────────────────────────────┤
│  ┌─────────────────┐  ┌─────────────────┐  ┌─────────────────┐      │
│  │   Presentation  │  │   Application   │  │  Infrastructure  │      │
│  │        │        │  │        │        │  │        │        │      │
│  └────────┼────────┘  └────────┼────────┘  └────────┼────────┘      │
│           │                    │                    │               │
│  ┌────────▼────────┐  ┌────────▼────────┐  ┌────────▼────────┐      │
│  │   Components    │  │     Services    │  │    Adapters     │      │
│  │                 │  │                 │  │                 │      │
│  │ ┌─────────────┐ │  │ ┌─────────────┐ │  │ ┌─────────────┐ │      │
│  │ │  Field View │ │  │ │DecisionLogic│ │  │ │  SensorAPI  │ │      │
│  │ ├─────────────┤ │  │ ├─────────────┤ │  │ ├─────────────┤ │      │
│  │ │Sector Detail│ │  │ │GeometryEngine││  │ │WeatherAdapter││      │
│  │ ├─────────────┤ │  │ ├─────────────┤ │  │ ├─────────────┤ │      │
│  │ │Sensor Monitor│ │  │ │SafetyMonitor ││  │ │MockSensors  │ │      │
│  │ ├─────────────┤ │  │ ├─────────────┤ │  │ ├─────────────┤ │      │
│  │ │Decision Panel│ │  │ │ExperimentMgr ││  │ │MockWeather  │ │      │
│  │ └─────────────┘ │  │ └─────────────┘ │  │ └─────────────┘ │      │
│  └─────────────────┘  └─────────────────┘  └─────────────────┘      │
│           │                    │                    │               │
│           └────────────────────┴────────────────────┘               │
│                            │                                          │
│                   ┌────────▼────────┐                                 │
│                   │   State/Memory  │                                 │
│                   │                 │                                 │
│                   │ ┌─────────────┐ │                                 │
│                   │ │   Context   │ │                                 │
│                   │ │   Redux/Zustand│                                │
│                   │ ├─────────────┤ │                                 │
│                   │ │   Config    │ │                                 │
│                   │ │   IndexedDB │ │                                 │
│                   │ └─────────────┘ │                                 │
│                   └─────────────────┘                                 │
└─────────────────────────────────────────────────────────────────────┘
```

## 2. Core Component Design

### 2.1 Presentation Layer

#### FieldView Component
- **Purpose**: Main canvas for field visualization
- **Responsibility**: Render pivot sectors, sensor locations, spray zones
- **Props**: Field dimensions, pivot center, sensor data, spray recommendations
- **Key Features**:
  - Sector color-coded by spray status (not sprayed, recommended, unsafe, completed)
  - Real-time sensor data overlay
  - Arabic/English RTL toggle

#### SectorDetail Component
- **Purpose**: Detailed inspection of individual sectors
- **Responsibility**: Display sensor readings, decision rationale, safety margins
- **Features**:
  - Decision confidence meter
  - Safety violation indicators
  - Data quality indicators

#### SensorMonitor Component
- **Purpose**: Real-time sensor status display
- **Responsibility**: Aggregate sensor health, data freshness, anomaly detection
- **Display**: Status cards for each sensor type

#### DecisionPanel Component
- **Purpose**: Show spraying recommendations and rationale
- **Responsibility**: Translate decision engine output to user actionable items
- **Features**:
  - Confidence levels
  - Safety explanations
  - Chemical usage estimates

### 2.2 Application Services

#### GeometryEngine Service
- **Purpose**: Calculate pivot sector divisions and boundaries
- **Key Functions**:
  ```typescript
  calculateSectors(pivotRadius: number, sectorCount: number): Sector[]
  calculateSectorCenter(sectorIndex: number, totalSectors: number): Point
  pointInSector(point: Point, sector: Sector): boolean
  sectorOverlap(sector1: Sector, sector2: Sector): boolean
  ```
- **Dependencies**: None (pure function)

#### DecisionLogic Service
- **Purpose**: Generate spraying recommendations based on sensor data
- **Algorithm Flow**:
  1. Aggregate sensor readings per sector
  2. Calculate pest pressure index
  3. Apply confidence thresholds
  4. Evaluate safety constraints
  5. Generate recommendation with rationale

#### SafetyMonitor Service
- **Purpose**: Enforce safety constraints before any recommendation
- **Checks**:
  - Wind speed limits
  - Rain detection
  - Personnel presence
  - Chemical buffer zones
  - Sector overlap prevention
  - Operating boundaries

#### ExperimentManager Service
- **Purpose**: Enable and track scientific experiments
- **Responsibilities**:
  - Load experiment configurations
  - Track experiment progress
  - Record synthetic data with experiment metadata
  - Generate experiment reports

### 2.3 Infrastructure Adapters

#### SensorAPI Adapter
- **Purpose**: Interface with physical sensor hardware
- **Phase 0 Implementation**: Mock sensors returning synthetic data
- **Design**: Adapter pattern allows future hardware integration
- **Methods**:
  ```typescript
  readMoistureSensor(id: string): SensorReading
  readPestSensor(id: string): SensorReading
  readAllSensors(): SensorAggregate
  getSensorStatus(): SensorHealth[]
  ```

#### MockSensors (Implementation)
- **Purpose**: Generate deterministic synthetic sensor data
- **Features**:
  - Configurable pest species (none pre-selected)
  - Data quality injection (missing, invalid, noisy)
  - Experiment-specific scenarios
  - Reproducible random seeds

#### WeatherAdapter
- **Purpose**: Interface with weather conditions
- **Phase 0 Implementation**: Configurable mock weather
- **Future**: Integration with weather station API
- **Constraints**: Safety check inputs to SafetyMonitor

#### MockWeather
- **Purpose**: Generate weather conditions for simulation
- **Parameters**: Wind speed/direction, precipitation, temperature
- **Use Cases**: Testing safety interlocks, spray drift models

## 3. Data Architecture

### 3.1 Sensor Data Model

```typescript
interface SensorReading {
  sensorId: string;
  type: SensorType;          // 'moisture' | 'pest' | 'weather'
  timestamp: Date;
  value: number;
  confidence: number;        // 0-1 scale
  quality: MeasurementQuality; // 'valid' | 'invalid' | 'missing'
  metadata?: Record<string, unknown>;
}

interface SensorAggregate {
  readings: SensorReading[];
  timestamp: Date;
  overallHealth: 'healthy' | 'degraded' | 'critical';
}
```

### 3.2 Sector Data Model

```typescript
interface Sector {
  id: string;
  index: number;
  center: Point;
  radius: number;
  angleStart: number;     // radians
  angleEnd: number;       // radians
  sensorAssignments: string[]; // sensor IDs assigned to this sector
  data?: SectorData;      // populated when sensors read
}

interface SectorData {
  moisture: number;           // average from assigned sensors
  pestPressure: PestPressure; // calculated from pest sensors
  confidence: number;         // data confidence
  quality: 'valid' | 'degraded' | 'invalid';
}
```

### 3.3 Decision Model

```typescript
interface Decision {
  sectorId: string;
  action: 'spray' | 'skip' | 'monitor';
  confidence: number;        // overall confidence (0-1)
  safetyLevel: 'safe' | 'conditional' | 'unsafe';
  rationale: DecisionRationale[];
  chemicalVolume: number;    // liters (synthetic estimate, NOT operational control)
  experimentContext?: string;
}

interface DecisionRationale {
  type: 'sensor_data' | 'safety_margin' | 'confidence_threshold' | 'chemical_budget';
  explanation: string;      // user-facing, localizable
  weight: number;           // contribution to decision (0-1)
}
```

### 3.4 Experiment Data Model

```typescript
interface Experiment {
  id: string;
  name: string;
  description: string;
  phase: number;            // corresponds to roadmap phase
  status: 'planned' | 'running' | 'completed' | 'blocked';
  config: ExperimentConfig;
  results?: ExperimentResults;
}

interface ExperimentConfig {
  seed: number;             // for reproducibility
  scenarios: ScenarioConfig[]; // different test conditions
  metrics: string[];        // what to measure
  acceptanceCriteria: Criteria[];
}

interface ExperimentResults {
  runs: ExperimentRun[];
  analysis: AnalysisSummary;
  conclusion?: string;
}
```

## 4. State Management

### 4.1 Single Source of Truth

State is managed using a Redux-like pattern (implementation choice: Zustand preferred for simplicity):

```typescript
interface CropGuardianState {
  // Configuration
  pivot: PivotConfiguration;
  field: FieldConfiguration;
  language: 'ar' | 'en';

  // Sensors
  sensors: Map<string, SensorReading>;
  sensorHealth: SensorHealth[];

  // Geometry
  sectors: Sector[];
  pivotCenter: Point;

  // Decisions
  decisions: Map<string, Decision>;
  safetyViolations: SafetyViolation[];

  // Experiments
  currentExperiment?: Experiment;
  experimentStatus: ExperimentStatus;

  // UI State
  ui: UIState;
}
```

### 4.2 State Immutability

All state changes produce new state objects:
- No direct mutation
- Selectors for derived data
- Time-travel debugging support

### 4.3 Persistence Strategy

| Data Type | Storage | Rationale |
|-----------|---------|-----------|
| Config | IndexedDB | Large, structured |
| Experiments | IndexedDB | Large, versioned |
| UI State | Memory | Transient |
| Sensor History | Memory | Real-time only |

## 5. Safety Architecture

### 5.1 Safety Layering

```
┌──────────────────────────────────┐
│  Decision Recommendations        │
├──────────────────────────────────┤
│  Safety Monitor                  │ ← Block unsafe actions
├──────────────────────────────────┤
│  Decision Logic                  │ ← Generate recommendations
├──────────────────────────────────┤
│  Sensor Data + Weather           │ ← Inputs
└──────────────────────────────────┘
```

### 5.2 Safety Check Types

1. **Hard Safety**: Action blocked (emergency stop conditions)
2. **Soft Safety**: Action modified, warnings displayed
3. **Data Quality**: Confidence reduced, monitoring increased

### 5.3 Safety States

```typescript
type SafetyState = {
  wind: 'safe' | 'warning' | 'unsafe';
  rain: 'safe' | 'precipitation_detected' | 'heavy_precipitation';
  personnel: 'clear' | 'present_near_pivot' | 'emergency_stop';
  boundary: 'within_bounds' | 'approaching_limit' | 'exceeded';
  chemical: 'safe' | 'zone_conflict' | 'exceeded_limit';
};
```

## 6. Testing Architecture

### 6.1 Test Pyramid

```
        E2E Tests (10%)
       ╱         ╲
      ╱           ╲
  UI Tests (20%)   Integration (30%)
    ╱  ╲              ╱   ╲
   ╱    ╲            ╱     ╲
Unit (40%) ──────── Mocks/Fixtures (20%)
```

### 6.2 Component Isolation

- Presentational components: Pure function testing
- Service components: Dependency injection for mocking
- Integration tests: Real service composition

### 6.3 Simulation in Tests

All tests use synthetic data with configurable seeds:
- Deterministic test execution
- Reproducible experiment scenarios
- Clear synthetic data labeling

## 7. Internationalization Architecture

### 7.1 RTL Support

```typescript
const layoutConfig = {
  ltr: {
    direction: 'ltr',
    textAlignStart: 'left',
    textAlignEnd: 'right',
  },
  rtl: {
    direction: 'rtl',
    textAlignStart: 'right',
    textAlignEnd: 'left',
  },
};
```

### 7.2 Text Localization Files

```
src/
└── i18n/
    ├── ar.json          # Arabic strings (RTL)
    ├── en.json          # English strings (LTR)
    └── index.ts         # i18n configuration
```

## 8. Build and Deployment

### 8.1 Development

- HMR via Vite
- TypeScript strict mode
- ESLint + Prettier
- Component Storybook (Phase 1)

### 8.2 Production

- Optimized static assets
- Code splitting by route
- Service worker for offline (optional)
- Android build via Capacitor (Phase 8)

### 8.3 CI/CD Considerations

- Automated testing on PR
- Visual regression testing for RTL
- Security scanning
- Experiment reproduction verification

## 9. Non-Functional Requirements

### 9.1 Performance
- Field view render < 16ms (60fps)
- Decision calculation < 100ms
- State updates immutable, O(n) where n = sectors

### 9.2 Accessibility
- WCAG 2.1 AA compliance
- Screen reader support (Arabic/English)
- Keyboard navigation
- High contrast mode

### 9.3 Security
- No sensitive data in client
- JWT token handling (Phase 7)
- Input validation on all user data
- Secure storage for configurations

## 10. Architecture Decision Records (ADRs)

### ADR-001: State Management Library
**Status**: Proposed
**Context**: Need state management for complex field data
**Decision**: Zustand (lightweight, TypeScript-first)
**Alternatives**: Redux Toolkit, Jotai, React Context
**Consequences**: Simple API, good TypeScript support, small bundle size

### ADR-002: RTL Layout Strategy
**Status**: Proposed
**Context**: Arabic default, English support required
**Decision**: CSS logical properties + Tailwind RTL plugin
**Alternatives**: Separate layouts, direction CSS property
**Consequences**: Single codebase, consistent transforms, future-proof

### ADR-003: Sensor API Abstraction
**Status**: Proposed
**Context**: Current mocks, future hardware integration
**Decision**: Adapter pattern with dependency injection
**Alternatives**: Direct import, configuration object
**Consequences**: Easy testing, clear hardware boundary, extensible