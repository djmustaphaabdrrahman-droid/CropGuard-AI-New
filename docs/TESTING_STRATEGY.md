# CropGuard AI Testing Strategy

## 1. Testing Philosophy

Testing in CropGuard AI follows a layered approach that prioritizes:
- **Reproducibility**: All tests must be deterministic using seeded synthetic data
- **Scientific Rigor**: Tests validate against experiment criteria
- **Safety Validation**: Safety interlocks are tested exhaustively
- **RTL Compatibility**: Arabic and English layouts tested independently

---

## 2. Test Architecture

### 2.1 Test Pyramid

```
        E2E Tests (10%) - 150 tests
       ╱         ╲
      ╱           ╲
  UI Tests (20%)   Integration (30%) - 400 tests
    ╱  ╲              ╱   ╲
   ╱    ╲            ╱     ╲
        Unit (40%) - 800 tests   Mocks/Fixtures (20%) - 200
```

### 2.2 Synthetic Data in Testing

All test scenarios use synthetic data with configurable seeds:
- **Determinism**: Same seed → identical behavior
- **Reproducibility**: Failed tests can be re-run identically
- **Experiment Alignment**: Test scenarios mirror E1-E4 experiments
- **Documentation**: Synthetic data source clearly labeled in all artifacts

---

## 3. Test Categories

### 3.1 Unit Tests

**Coverage Target**: 70% statement coverage, 60% branch coverage

| Component | Test Areas | Framework | Target Count |
|-----------|------------|-----------|--------------|
| GeometryEngine | Sector calculations, boundaries, overlap | Vitest | 120 |
| DecisionLogic | Recommendations, confidence, rationale | Vitest | 180 |
| SafetyMonitor | All safety checks | Vitest | 150 |
| MockSensors | Data generation, quality injection | Vitest | 100 |
| MockWeather | Condition generation | Vitest | 30 |
| Utilities | Helpers, formatters, validators | Vitest | 120 |

**Example Unit Test Structure**:
```typescript
describe('GeometryEngine', () => {
  describe('calculateSectors', () => {
    it('calculates correct number of sectors', () => {
      const result = calculateSectors(100, 8);
      expect(result).toHaveLength(8);
    });

    it('centers are equidistant from pivot', () => {
      const sectors = calculateSectors(100, 8);
      sectors.forEach(sector => {
        const dist = distance(sector.center, pivotCenter);
        expect(dist).toBeCloseTo(100 * Math.cos(Math.PI/8));
      });
    });

    it('generates reproducible sectors with same seed', () => {
      const s1 = calculateSectorsWithSeed(100, 8, 42);
      const s2 = calculateSectorsWithSeed(100, 8, 42);
      expect(s1).toEqual(s2);
    });
  });
});
```

### 3.2 Integration Tests

**Coverage Target**: All service compositions

| Suite | Components Tested | Purpose |
|-------|------------------|---------|
| SensorIntegration | SensorAPI, MockSensors, WeatherAdapter | Data flow from sensors to state |
| DecisionPipeline | GeometryEngine, DecisionLogic, SafetyMonitor | Full decision workflow |
| ExperimentRunner | ExperimentManager, MockSensors, DataStore | Experiment execution |

### 3.3 UI Tests

**Framework**: React Testing Library + Vitest

| Component | Test Areas | Priority |
|-----------|------------|----------|
| FieldView | Rendering, interactions, RTL layout | High |
| SectorDetail | Data display, explanations | High |
| SensorMonitor | Status indicators, alerts | Medium |
| DecisionPanel | Recommendations, confidence | High |
| LanguageToggle | Arabic/English switch | Medium |

**RTL Testing Approach**:
```typescript
it('renders correctly in Arabic RTL mode', () => {
  const { container } = render(
    <App language="ar" />
  );

  // Check direction
  expect(container.querySelector('html')).toHaveStyle({
    direction: 'rtl'
  });

  // Verify no layout breaks
  expect(container.querySelector('.field-view')).toBeInTheDocument();
});
```

### 3.4 End-to-End Tests

**Framework**: Playwright (browser testing)

**Test Scenarios**:
1. Full decision cycle (sensor read → recommendation)
2. Safety violation handling
3. Language switching
4. Experiment execution
5. Report generation
6. Offline mode

---

## 4. Experiment Testing Alignment

### E1: Geometry and Sector Assignment

| Test Category | Test Cases |
|---------------|------------|
| Unit Tests | Sector boundary calculation accuracy |
| Unit Tests | Point-in-sector assignment |
| Unit Tests | Sector overlap detection |
| Integration | Sensor-to-sector mapping accuracy |
| E2E | Full field sector visualization |

**Acceptance Criteria Tests**:
- [ ] 1000 boundary points assigned correctly (>99.9% accuracy)
- [ ] Sector calculation latency < 50ms
- [ ] Edge sectors (0°, 90°, 180°, 270°) correctly handled

### E2: Sensor Data Quality and Consistency

| Test Category | Test Cases |
|---------------|------------|
| Unit Tests | Data quality flag propagation |
| Unit Tests | Missing data detection |
| Unit Tests | Invalid data handling |
| Integration | Sensor health monitoring |
| E2E | Data consistency across scenarios |

**Key Test Scenarios**:
- 10% missing data in 3 consecutive readings
- Invalid data (out-of-range values)
- Noisy data (±10% variation)
- Mixed quality data streams

### E3: Decision-Support Consistency and Explainability

| Test Category | Test Cases |
|---------------|------------|
| Unit Tests | Same inputs produce same outputs |
| Unit Tests | Confidence scoring accuracy |
| Unit Tests | Rationale generation completeness |
| Integration | Decision traceability |
| E2E | End-to-end decision flow |

**Consistency Tests**:
```typescript
it('produces identical decisions with same input data', () => {
  const dataSeed = 12345;
  const sensors1 = generateSensors(dataSeed);
  const sensors2 = generateSensors(dataSeed);

  const decision1 = makeDecision(sensors1);
  const decision2 = makeDecision(sensors2);

  expect(decision1).toEqual(decision2);
});
```

### E4: Targeted Spraying Simulation, Coverage, and Safety

| Test Category | Test Cases |
|---------------|------------|
| Unit Tests | Coverage calculation |
| Unit Tests | Spray drift modeling |
| Integration | Safety interlock effectiveness |
| Integration | Chemical budget tracking |
| E2E | Full spraying simulation |

**Safety Tests**:
- Wind > 15 mph prevents spraying
- Rain detection triggers hold
- Personnel presence detected → spraying blocked
- Chemical buffer zones enforced
- Sector overlap prevention

---

## 5. RTL-Specific Testing

### 5.1 Layout Tests

| Test | Description |
|------|-------------|
| Text Alignment | Arabic text right-aligned, English left-aligned |
| Icon Positioning | Icons maintain proper relationship to text |
| Scroll Behavior | Natural scroll direction in each language |
| Form Inputs | Text direction follows language |
| Mixed Content | Bilingual labels display correctly |

### 5.2 CSS Logical Properties

Tests verify usage of:
- `margin-inline-start` instead of `margin-left`
- `padding-inline-end` instead of `padding-right`
- `text-align: start` instead of `text-align: left`

---

## 6. Safety Testing Protocol

### 6.1 Safety Test Matrix

| Scenario | Expected Outcome | Test Type |
|----------|------------------|-----------|
| Wind 20 mph | Spraying blocked | Integration |
| Rain detected | Spraying hold | Integration |
| Personnel in field | Zone spraying blocked | Integration |
| Battery < 20% | Reduced spray rate | Integration |
| Sensor failure | Sector monitoring mode | Unit |
| GPS signal lost | Position uncertainty | Unit |

### 6.2 Unsafe Condition Tests

All tests must verify:
- Unsafe conditions cannot proceed
- User receives clear warning
- Safety rationale is explainable
- System state is auditable

---

## 7. Test Data Strategy

### 7.1 Synthetic Data Generation

```typescript
interface TestDataSet {
  scenario: string;
  seed: number;
  description: string;
  expected: TestExpectation;
}

const geometryTestData: TestDataSet[] = [
  {
    scenario: 'standard_pentagon',
    seed: 1001,
    description: '5-sector pivot with standard radius (simulated estimate)',
    expected: { sectors: 5, overlap: 0 }
  },
  {
    scenario: 'edge_case_full',
    seed: 1002,
    description: 'Full 360° coverage scenario (simulated estimate)',
    expected: { sectors: 8, overlap: 0 }
  }
];
```

### 7.2 Data Quality Scenarios

All test data must be explicitly labeled:
```typescript
{
  type: 'synthetic_test_data',
  source: 'mock_sensor_generator',
  seed: 42,
  quality_profile: '90_percent_valid_10_percent_missing'
}
```

---

## 8. Test Execution

### 8.1 CI/CD Pipeline

```yaml
# .github/workflows/test.yml
stages:
  1. Unit Tests (parallel)
  2. Integration Tests
  3. UI Tests (cross-browser)
  4. E2E Tests
  5. Safety Validation
  6. RTL Verification
  7. Experiment Reproduction
```

### 8.2 Local Development

```bash
# Run all tests
npm test

# Run specific category
npm run test:unit
npm run test:integration
npm run test:ui
npm run test:e2e

# Run with coverage
npm run test:coverage

# Run safety tests
npm run test:safety

# Run RTL tests
npm run test:rtl
```

---

## 9. Test Metrics and Reporting

### 9.1 Coverage Requirements

| Metric | Requirement | Measurement |
|--------|-------------|-------------|
| Statement Coverage | 70% minimum | Vitest coverage |
| Branch Coverage | 60% minimum | Vitest coverage |
| Safety Code Coverage | 100% | Manual verification |
| RTL Code Coverage | 90% | Visual + DOM checks |

### 9.2 Experiment Validation Metrics

Each experiment test suite must verify:

**E1 Metrics**:
- Sector assignment accuracy ≥ 99.9%
- Boundary detection false positive rate < 0.1%

**E2 Metrics**:
- Data quality flag accuracy = 100%
- Missing data handling time < 100ms

**E3 Metrics**:
- Decision consistency = 100% (same inputs)
- Rationale correlation with factors ≥ 0.95

**E4 Metrics**:
- Safety interlock effectiveness = 100%
- Coverage calculation accuracy ≥ 99%

### 9.3 Performance Benchmarks

| Operation | Target | Measurement |
|-----------|--------|-------------|
| Decision Latency | < 100ms | Vitest timing |
| Sector Calculation | < 50ms | Benchmark tests |
| State Update | < 20ms | Profiler |
| UI Render | < 16ms | React Profiler |

---

## 10. Quality Gates

### 10.1 Pre-Commit Checks

```bash
# All must pass
npm run lint
npm run test:unit
npm run type:check
npm run format:check
```

### 10.2 Pull Request Requirements

- [ ] All CI tests pass
- [ ] Coverage maintained or increased
- [ ] No new safety-critical failures
- [ ] RTL tests pass in both languages
- [ ] Experiment reproduction verified (if data changes)

### 10.3 Release Readiness

- [ ] Full test suite passes
- [ ] Coverage report generated
- [ ] Safety audit completed
- [ ] RTL verification complete
- [ ] Performance benchmarks recorded
- [ ] Experiment metrics validated

---

## 11. Test Maintenance

### 11.1 Test Data Versioning

- All test fixtures versioned with code
- Seed values documented and stable
- Synthetic data generation versioned
- Experiment test data aligned with E1-E4

### 11.2 Test Refactoring Guidelines

1. Refactor tests alongside production code
2. Maintain coverage targets
3. Document new test scenarios
4. Verify experiment alignment preserved

---

## 12. Glossary

| Term | Definition |
|------|------------|
| Synthetic Data | Generated test data, not field observations |
| RTL | Right-to-left layout (Arabic) |
| LTR | Left-to-right layout (English) |
| Safety Interlock | Software mechanism preventing unsafe operation |
| Confidence Score | Numerical measure of decision reliability |
| Coverage | Percentage of sectors receiving appropriate treatment |

---

## 13. Test Tools and Configuration

```json
{
  "vitest": {
    "environment": "jsdom",
    "globals": true,
    "coverage": {
      "provider": "c8",
      "reporter": ["text", "html", "lcov"],
      "thresholds": {
        "statements": 70,
        "branches": 60,
        "functions": 75,
        "lines": 70
      }
    }
  },
  "playwright": {
    "use": {
      "viewport": { "width": 1280, "height": 720 },
      "locale": "ar-SA"
    }
  }
}
```