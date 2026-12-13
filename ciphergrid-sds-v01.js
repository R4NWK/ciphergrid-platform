/* ==================================================
   CIPHERGRID SCIENTIFIC DATA STANDARD
   CG-SDS v0.1.0
   Scientific Registry Foundation
   ================================================== */

"use strict";

const CGSDS = (() => {

  const VERSION = "0.1.0";
  const STANDARD = "CG-SDS";

  // 01 — Scientific Research Domains

  const DOMAINS = Object.freeze([
    "MATHEMATICAL",
    "GEOMETRIC",
    "PHYSICAL",
    "ELECTRICAL",
    "MAGNETIC",
    "THERMAL",
    "MECHANICAL",
    "ACOUSTIC",
    "OPTICAL",
    "CHEMICAL",
    "MULTIPHYSICS"
  ]);

  // 02 — Evidence Origins

  const EVIDENCE = Object.freeze([
    "MATHEMATICAL",
    "CALCULATED",
    "SIMULATED",
    "MEASURED",
    "IMPORTED",
    "HYPOTHESIS"
  ]);

  // 03 — Verification Status

  const VERIFICATION = Object.freeze([
    "UNVERIFIED",
    "NUMERICALLY_VERIFIED",
    "SYMBOLICALLY_VERIFIED",
    "FORMALLY_VERIFIED",
    "EXPERIMENTALLY_VALIDATED",
    "FAILED"
  ]);

  // 04 — Computational Engine Registry

  const ENGINES = Object.freeze([
    "JAVASCRIPT",
    "RUST_WASM",
    "PYTHON",
    "SYMPY",
    "SAGEMATH",
    "JULIA",
    "LEAN4",
    "CG_ADI",
    "CG_V100",
    "CG_DAQ",
    "CG_IP"
  ]);

  // 05 — Energy Classification

  const ENERGY = Object.freeze([
    "ELECTRICAL",
    "MAGNETIC",
    "ELECTROSTATIC",
    "KINETIC",
    "POTENTIAL",
    "ELASTIC",
    "THERMAL",
    "ACOUSTIC",
    "RADIANT",
    "CHEMICAL",
    "NUCLEAR"
  ]);
  // 06 — Scientific Unit Registry
  // Dimensions: [mass, length, time, current,
  // temperature, amount, luminous intensity]

  const UNITS = Object.freeze({

    "1": [0,0,0,0,0,0,0],
    "kg": [1,0,0,0,0,0,0],
    "m": [0,1,0,0,0,0,0],
    "s": [0,0,1,0,0,0,0],
    "A": [0,0,0,1,0,0,0],
    "K": [0,0,0,0,1,0,0],
    "mol": [0,0,0,0,0,1,0],
    "cd": [0,0,0,0,0,0,1],

    "m2": [0,2,0,0,0,0,0],
    "m3": [0,3,0,0,0,0,0],
    "m/s": [0,1,-1,0,0,0,0],
    "m/s2": [0,1,-2,0,0,0,0],

    "Hz": [0,0,-1,0,0,0,0],
    "N": [1,1,-2,0,0,0,0],
    "Pa": [1,-1,-2,0,0,0,0],
    "J": [1,2,-2,0,0,0,0],
    "W": [1,2,-3,0,0,0,0],

    "C": [0,0,1,1,0,0,0],
    "V": [1,2,-3,-1,0,0,0],
    "ohm": [1,2,-3,-2,0,0,0],
    "F": [-1,-2,4,2,0,0,0],
    "H": [1,2,-2,-2,0,0,0],
    "T": [1,0,-2,-1,0,0,0],
    "Wb": [1,2,-2,-1,0,0,0],

    "kg/m3": [1,-3,0,0,0,0,0],
    "J/K": [1,2,-2,0,-1,0,0],
    "J/(kg*K)": [0,2,-2,0,-1,0,0],
    "W/(m*K)": [1,1,-3,0,-1,0,0]

  });

  Object.values(UNITS).forEach(Object.freeze);

  // 07 — Unit Validation

  function isValidUnit(unit) {
    return Object.prototype.hasOwnProperty.call(
      UNITS, unit
    );
  }

  function getDimensions(unit) {
    if (!isValidUnit(unit)) {
      throw new Error("Unknown unit: " + unit);
    }

    return [...UNITS[unit]];
  }

  function areCompatible(unitA, unitB) {
    const a = getDimensions(unitA);
    const b = getDimensions(unitB);

    return a.every((value, i) => value === b[i]);
  }

  // 08 — Dimensional Operations

  function multiplyDimensions(a, b) {
    return a.map((value, i) => value + b[i]);
  }

  function divideDimensions(a, b) {
    return a.map((value, i) => value - b[i]);
  }

  function powerDimensions(a, exponent) {
    return a.map(value => value * exponent);
  }
  // 09 — Scientific Quantity Constructor

  function createQuantity(value, unit, uncertainty = null) {

    if (!Number.isFinite(value)) {
      throw new Error("Invalid scientific value");
    }

    if (!isValidUnit(unit)) {
      throw new Error("Invalid scientific unit");
    }

    if (uncertainty !== null &&
        (!Number.isFinite(uncertainty) ||
         uncertainty < 0)) {
      throw new Error("Invalid uncertainty");
    }

    return {
      value,
      unit,
      dimensions: getDimensions(unit),
      uncertainty
    };
  }

  // 10 — Scientific Identity

  function createId(prefix = "CG") {
    return prefix + "-" + crypto.randomUUID();
  }

  // 11 — Evidence Constructor

  function createEvidence(options = {}) {

    const {
      origin = "MATHEMATICAL",
      verification = "UNVERIFIED",
      engine = "JAVASCRIPT",
      source = null,
      assumptions = [],
      references = []
    } = options;

    if (!EVIDENCE.includes(origin)) {
      throw new Error("Invalid evidence origin");
    }

    if (!VERIFICATION.includes(verification)) {
      throw new Error("Invalid verification status");
    }

    if (!ENGINES.includes(engine)) {
      throw new Error("Unknown computational engine");
    }

    if (!Array.isArray(assumptions) ||
        !Array.isArray(references)) {
      throw new Error("Invalid evidence metadata");
    }

    return {
      id: createId("CG-EV"),
      origin,
      verification,
      engine,
      source,
      assumptions: [...assumptions],
      references: [...references],
      timestamp: new Date().toISOString()
    };
  }

  // 12 — Measurement Constructor

  function createMeasurement(options = {}) {

    const {
      name,
      value,
      unit,
      uncertainty = null,
      instrumentId = null,
      calibration = null,
      objectId = null,
      conditions = {},
      source = null
    } = options;

    if (typeof name !== "string" ||
        !name.trim()) {
      throw new Error("Measurement name required");
    }

    return {
      id: createId("CG-DAQ"),
      name: name.trim(),
      quantity: createQuantity(
        value, unit, uncertainty
      ),
      instrumentId,
      calibration,
      objectId,
      conditions,
      evidence: createEvidence({
        origin: "MEASURED",
        verification: "UNVERIFIED",
        engine: "CG_DAQ",
        source
      }),
      timestamp: new Date().toISOString()
    };
  }
  // 13 — Unified Scientific Research Record

  function createResearchRecord(options = {}) {

    const {
      title = "Untitled Research",
      module = "CG-SDS",
      domain = "MATHEMATICAL",
      description = ""
    } = options;

    if (!DOMAINS.includes(domain)) {
      throw new Error("Invalid research domain");
    }

    const timestamp = new Date().toISOString();

    return {

      id: createId("CG-R"),
      standard: STANDARD,
      schemaVersion: VERSION,
      title,
      module,
      domain,
      description,

      createdAt: timestamp,
      updatedAt: timestamp,

      geometry: {
        family: null,
        coordinateSystem: "CARTESIAN",
        coordinateUnit: null,
        dimensions: null,
        parameters: {},
        objects: [],
        relationships: [],
        networks: [],
        metrics: {}
      },

      mathematics: {
        equations: [],
        constants: [],
        variables: [],
        constraints: [],
        invariants: [],
        thresholds: [],
        results: []
      },

      materials: [],

      energy: {
        sources: [],
        classifications: [],
        transfers: [],
        conversions: [],
        losses: [],
        storedEnergy: [],
        conservationChecks: []
      },

      instruments: [],
      measurements: [],

      verification: {
        status: "UNVERIFIED",
        predictions: [],
        comparisons: [],
        deviations: [],
        validationResults: []
      },

      discoveries: [],
      hypotheses: [],
      patentReferences: [],
      evidence: [],
      computationalRuns: [],
      researchHistory: []

    };
  }

  // 14 — Research History

  function addHistory(record, action, details = {}) {

    const timestamp = new Date().toISOString();

    record.researchHistory.push({
      id: createId("CG-H"),
      action,
      details,
      timestamp
    });

    record.updatedAt = timestamp;

    return record;
  }
  // 15 — Scientific Quantity Validation

  function validateQuantity(quantity) {

    const errors = [];

    if (!quantity || typeof quantity !== "object") {
      return {
        valid: false,
        errors: ["Missing scientific quantity"]
      };
    }

    if (!Number.isFinite(quantity.value)) {
      errors.push("Invalid numerical value");
    }

    if (!isValidUnit(quantity.unit)) {
      errors.push("Unknown scientific unit");
    } else {

      const expected = getDimensions(quantity.unit);

      if (!Array.isArray(quantity.dimensions) ||
          quantity.dimensions.length !== 7 ||
          !expected.every((v, i) =>
            v === quantity.dimensions[i])) {

        errors.push("Dimensional inconsistency");
      }
    }

    if (quantity.uncertainty !== null &&
        (!Number.isFinite(quantity.uncertainty) ||
         quantity.uncertainty < 0)) {

      errors.push("Invalid uncertainty");
    }

    return {
      valid: errors.length === 0,
      errors
    };
  }

  // 16 — Evidence Validation

  function validateEvidence(evidence) {

    const errors = [];

    if (!evidence || typeof evidence !== "object") {
      return {
        valid: false,
        errors: ["Missing evidence record"]
      };
    }

    if (!EVIDENCE.includes(evidence.origin)) {
      errors.push("Invalid evidence origin");
    }

    if (!VERIFICATION.includes(evidence.verification)) {
      errors.push("Invalid verification status");
    }

    if (!ENGINES.includes(evidence.engine)) {
      errors.push("Unrecognized computational engine");
    }

    if (!Array.isArray(evidence.assumptions)) {
      errors.push("Invalid assumptions registry");
    }

    if (!Array.isArray(evidence.references)) {
      errors.push("Invalid reference registry");
    }

    return {
      valid: errors.length === 0,
      errors
    };
  }

  // 17 — Research Record Validation

  function validateResearchRecord(record) {

    const errors = [];
    const warnings = [];

    if (!record || typeof record !== "object") {
      return {
        valid: false,
        errors: ["Missing research record"],
        warnings
      };
    }

    if (record.standard !== STANDARD) {
      errors.push("Unrecognized scientific standard");
    }

    if (record.schemaVersion !== VERSION) {
      errors.push("Unsupported schema version");
    }

    if (!record.id) {
      errors.push("Missing research identifier");
    }

    if (!DOMAINS.includes(record.domain)) {
      errors.push("Invalid research domain");
    }

    const requiredSections = [
      "geometry",
      "mathematics",
      "materials",
      "energy",
      "instruments",
      "measurements",
      "verification",
      "discoveries",
      "hypotheses",
      "patentReferences",
      "evidence",
      "computationalRuns",
      "researchHistory"
    ];

    for (const section of requiredSections) {
      if (record[section] == null) {
        errors.push("Missing section: " + section);
      }
    }

    if (record.geometry &&
        record.geometry.coordinateUnit == null) {

      warnings.push(
        "Physical coordinate units unassigned"
      );
    }

    if (!Array.isArray(record.measurements)) {
      errors.push("Invalid measurements registry");
    } else {

      for (const measurement of record.measurements) {

        const quantityCheck = validateQuantity(
          measurement?.quantity
        );

        const evidenceCheck = validateEvidence(
          measurement?.evidence
        );

        errors.push(...quantityCheck.errors);
        errors.push(...evidenceCheck.errors);
      }
    }

    if (!Array.isArray(record.evidence)) {
      errors.push("Invalid evidence registry");
    } else {

      for (const item of record.evidence) {
        const result = validateEvidence(item);
        errors.push(...result.errors);
      }
    }

    if (!VERIFICATION.includes(
        record.verification?.status)) {

      errors.push("Invalid research verification status");
    }

    if (record.verification?.status ===
        "UNVERIFIED") {

      warnings.push(
        "Research has not been independently verified"
      );
    }

    return {
      valid: errors.length === 0,
      errors,
      warnings,
      checkedAt: new Date().toISOString()
    };
  }
  // 18 — G03 Compatibility Adapter

  function importG03(experiment) {

    if (!experiment ||
        typeof experiment !== "object" ||
        typeof experiment.id !== "string" ||
        !experiment.id.startsWith("G03-E-")) {

      throw new Error("Invalid G03 experiment");
    }

    if (!["0.1.0", "0.1.1"].includes(
        experiment.version)) {

      throw new Error("Unsupported G03 version");
    }

    const clone = value =>
      JSON.parse(JSON.stringify(value));

    const record = createResearchRecord({
      title: "G03 Geometry Experiment",
      module: "CG-G03",
      domain: "MATHEMATICAL",
      description: "Imported G03 research experiment"
    });

    // Preserve original research identity

    record.originalExperiment = {
      id: experiment.id,
      version: experiment.version,
      timestamp: experiment.timestamp
    };

    // Geometry translation

    record.geometry.family = "G03";
    record.geometry.mode = experiment.mode;
    record.geometry.dimensions = 2;
    record.geometry.coordinateUnit = null;

    record.geometry.parameters =
      clone(experiment.parameters || {});

    record.geometry.core =
      clone(experiment.core || null);

    record.geometry.objects =
      clone(experiment.objects || []);

    record.geometry.networks = [
      {
        type: "TANGENCY",
        edges: clone(experiment.contacts || [])
      },
      {
        type: "INTERSECTION",
        edges: clone(experiment.intersections || [])
      }
    ];

    // Preserve mathematical metrics

    record.geometry.metrics = {
      objectCount: experiment.objectCount ?? null,
      pairCount: experiment.pairCount ?? null,
      relationshipCounts:
        clone(experiment.relationshipCounts || {}),
      connectivity:
        clone(experiment.connectivity || null),
      networkConnectivity:
        clone(experiment.networkConnectivity || null),
      distribution:
        clone(experiment.distribution || null)
    };

    // Mathematical constants

    if (Number.isFinite(experiment.goldenRatio)) {

      record.mathematics.constants.push({
        name: "Golden Ratio",
        symbol: "phi",
        quantity: createQuantity(
          experiment.goldenRatio, "1"
        )
      });
    }

    if (Number.isFinite(experiment.goldenAngle)) {

      record.mathematics.constants.push({
        name: "Golden Angle",
        value: experiment.goldenAngle,
        unit: "degree"
      });
    }

    // Preserve computational performance

    if (experiment.performance) {

      record.computationalRuns.push({
        engine: "JAVASCRIPT",
        module: "CG-G03",
        version: experiment.version,
        performance: clone(experiment.performance)
      });
    }

    // Import completeness

    record.importMetadata = {
      sourceModule: "CG-G03",
      objectsIncluded:
        Array.isArray(experiment.objects),
      contactsIncluded:
        Array.isArray(experiment.contacts),
      intersectionsIncluded:
        Array.isArray(experiment.intersections),
      originalRecordPreserved: true
    };

    record.sourceRecord = clone(experiment);

    // Scientific evidence

    record.evidence.push(createEvidence({
      origin: "IMPORTED",
      verification: "UNVERIFIED",
      engine: "JAVASCRIPT",
      source: experiment.id,
      assumptions: [
        "Abstract mathematical coordinates",
        "Physical dimensions unassigned",
        "Electrical behavior not established"
      ]
    }));

    addHistory(record, "G03_IMPORT", {
      sourceId: experiment.id,
      sourceVersion: experiment.version
    });

    return record;
  }
  // 19 — Standard Information

  function getStandardInfo() {

    return {
      name: STANDARD,
      version: VERSION,
      domains: DOMAINS.length,
      evidenceTypes: EVIDENCE.length,
      verificationTypes: VERIFICATION.length,
      registeredEngines: ENGINES.length,
      energyTypes: ENERGY.length,
      registeredUnits: Object.keys(UNITS).length
    };
  }

  // 20 — Public Scientific Interface

  return Object.freeze({

    VERSION,
    STANDARD,

    DOMAINS,
    EVIDENCE,
    VERIFICATION,
    ENGINES,
    ENERGY,
    UNITS,

    getStandardInfo,

    isValidUnit,
    getDimensions,
    areCompatible,

    multiplyDimensions,
    divideDimensions,
    powerDimensions,

    createId,
    createQuantity,
    createEvidence,
    createMeasurement,
    createResearchRecord,

    addHistory,

    validateQuantity,
    validateEvidence,
    validateResearchRecord,

    importG03

  });

})();

// 21 — Global Module Registration

globalThis.CGSDS = CGSDS;

// 22 — Initialization Status

console.info(
  "CipherGrid Scientific Data Standard initialized",
  CGSDS.getStandardInfo()
);