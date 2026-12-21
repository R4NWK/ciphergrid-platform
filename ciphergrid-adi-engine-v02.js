"use strict";

/*
 * CipherGrid Adaptive Discovery Intelligence
 * Module: CG-ADI
 * Version: 0.2.0
 *
 * BLOCK 01
 * Mathematical Foundations
 */

const CGADI = (() => {

  const VERSION = "0.2.0";
  const MODULE = "CG-ADI";
  const EPSILON = 1e-9;

  const LIMITS = Object.freeze({
    maxObjects: 217,
    maxConfigurations: 1001,
    maxPairEvaluations: 1000000,
    maxRefinementDepth: 6,
    maxFollowUpInvestigations: 32,
    minRadiusStep: 0.000001
  });

  const RELATIONSHIPS = Object.freeze([
    "Coincident",
    "Intersection",
    "External Tangency",
    "Internal Tangency",
    "Containment",
    "Separation"
  ]);

  function tolerance(...values) {
    return EPSILON * Math.max(
      1,
      ...values.map(Math.abs)
    );
  }

  function degreesToRadians(degrees) {
    return degrees * Math.PI / 180;
  }

  function cartesianDistance(a, b) {
    return Math.hypot(
      b.x - a.x,
      b.y - a.y
    );
  }

  function cosineDistance(a, b, theta) {

    if (![a, b, theta].every(Number.isFinite)) {
      throw new Error("Invalid cosine distance inputs.");
    }

    if (a < 0 || b < 0) {
      throw new Error("Radial distances cannot be negative.");
    }

    // Numerically stable equivalent
    // of the law of cosines.

    const angularTerm =
      Math.sin(theta / 2);

    return Math.hypot(
      a - b,
      2 * Math.sqrt(a) *
      Math.sqrt(b) * angularTerm
    );
  }

  function verifyDistance(a, b) {

    const cartesian = cartesianDistance(a, b);

    const cosine = cosineDistance(
      a.radialDistance,
      b.radialDistance,
      b.angle - a.angle
    );

    const discrepancy =
      Math.abs(cartesian - cosine);

    const allowedTolerance =
      tolerance(cartesian, cosine);

    return {
      cartesian,
      cosine,
      discrepancy,
      tolerance: allowedTolerance,
      passed: discrepancy <= allowedTolerance,
      method: "DUAL_FORMULA_COMPARISON"
    };
  }

  function classifyRelationship(d, r1, r2) {

    if (![d, r1, r2].every(Number.isFinite)) {
      throw new Error("Invalid relationship inputs.");
    }

    if (d < 0 || r1 <= 0 || r2 <= 0) {
      throw new Error("Invalid circle dimensions.");
    }

    const tol = tolerance(d, r1, r2);
    const sum = r1 + r2;
    const difference = Math.abs(r1 - r2);

    if (d <= tol && difference <= tol) {
      return "Coincident";
    }

    if (d > sum + tol) {
      return "Separation";
    }

    if (Math.abs(d - sum) <= tol) {
      return "External Tangency";
    }

    if (difference > tol &&
        Math.abs(d - difference) <= tol) {
      return "Internal Tangency";
    }

    if (d < difference - tol) {
      return "Containment";
    }

    return "Intersection";
  }
  /*
   * BLOCK 02
   * Geometry and Pair Registry
   */

  function generateGeometry(parameters) {

    const {
      count,
      scale,
      angle,
      rotation = 0, 
      growth = 1
    } = parameters;

    if (!Number.isInteger(count) ||
        count < 2 ||
        count > LIMITS.maxObjects) {
      throw new Error("Invalid object count.");
    }

    if (![scale, angle, rotation, growth]
        .every(Number.isFinite)) {
      throw new Error("Invalid geometry parameters.");
    }

    if (scale < 0.01 || scale > 10 ||
        angle < 0 || angle > 360 ||
        rotation < 0 || rotation > 360 ||
        growth < 0.25 || growth > 2) {
      throw new Error("Geometry outside supported limits.");
    }

    const objects = [];

    for (let i = 0; i < count; i++) {

      const radialDistance =
        scale * Math.pow(i, growth / 2);

      const theta = degreesToRadians(
        i * angle + rotation
      );

      objects.push({
        id: "G03-O-" +
          String(i).padStart(3, "0"),

        index: i,
        type: "Circle",

        x: radialDistance * Math.cos(theta),
        y: radialDistance * Math.sin(theta),
        z: 0,

        radialDistance,
        angle: theta,

        material: null,
        physicalInfluence: null,
        electronicDriver: null
      });
    }

    return objects;
  }

  function generatePairRegistry(objects) {

    const pairs = [];

    for (let i = 0; i < objects.length; i++) {

      for (let j = i + 1;
           j < objects.length; j++) {

        const a = objects[i];
        const b = objects[j];

        const verification =
          verifyDistance(a, b);

        if (!verification.passed) {

          throw new Error(
            "Distance verification failed: " +
            a.id + " / " + b.id
          );
        }

        pairs.push({

          id: "CG-P-" +
            String(i).padStart(3, "0") +
            "-" +
            String(j).padStart(3, "0"),

          objectA: a.id,
          objectB: b.id,

          indexA: i,
          indexB: j,

          distance: verification.cartesian,

          criticalRadius:
            verification.cartesian / 2,

          verification
        });
      }
    }

    const expected =
      objects.length *
      (objects.length - 1) / 2;

    if (pairs.length !== expected) {
      throw new Error(
        "Pair registry integrity failure."
      );
    }

    return pairs;
  }

  function summarizeDistanceVerification(pairs) {

    let maximumDiscrepancy = 0;
    let passed = 0;
    let failed = 0;

    for (const pair of pairs) {

      const verification = pair.verification;

      maximumDiscrepancy = Math.max(
        maximumDiscrepancy,
        verification.discrepancy
      );

      if (verification.passed) {
        passed++;
      } else {
        failed++;
      }
    }

    return {
      method: "DUAL_FORMULA_COMPARISON",
      formulas: [
        "CARTESIAN_DISTANCE",
        "STABLE_LAW_OF_COSINES"
      ],
      totalPairs: pairs.length,
      passed,
      failed,
      maximumDiscrepancy,
      integrity: failed === 0,
      independentVerification: false
    };
  }

  function registerAnalyticalThresholds(
    pairs,
    radiusStart,
    radiusEnd
  ) {

    const thresholds = [];

    for (const pair of pairs) {

      if (pair.distance <=
          tolerance(pair.distance)) {
        continue;
      }

      const radius = pair.criticalRadius;

      if (radius < radiusStart ||
          radius > radiusEnd) {
        continue;
      }

      thresholds.push({
        id: "CG-TH-" + pair.id,
        pairId: pair.id,

        objectA: pair.objectA,
        objectB: pair.objectB,

        radius,
        distance: pair.distance,

        equation: "r = d / 2",

        relationshipBefore: "Separation",
        relationshipAt: "External Tangency",
        relationshipAfter: "Intersection",

        eventType: "ANALYTICAL_THRESHOLD",

        verification: "DUAL_FORMULA_CHECKED",
        investigationStatus: "PENDING"
      });
    }

    thresholds.sort(
      (a, b) => a.radius - b.radius
    );

    return thresholds;
  }
  /*
   * BLOCK 03
   * Pair Tracking and Transition Intelligence
   */

  function createRelationshipCounts() {

    return Object.fromEntries(
      RELATIONSHIPS.map(name => [name, 0])
    );
  }

  function createEvaluationBudget() {

    let used = 0;

    return {

      consume(amount = 1) {

        if (!Number.isInteger(amount) ||
            amount < 1) {
          throw new Error("Invalid evaluation amount.");
        }

        if (used + amount >
            LIMITS.maxPairEvaluations) {
          throw new Error(
            "Computational evaluation budget exceeded."
          );
        }

        used += amount;
      },

      getUsed() {
        return used;
      },

      getRemaining() {
        return LIMITS.maxPairEvaluations - used;
      }
    };
  }

  function evaluateConfiguration(
    pairs,
    radius,
    budget,
    objectRadii = null
  ) {

    if (!Number.isFinite(radius) ||
        radius <= 0) {
      throw new Error("Invalid configuration radius.");
    }

    const counts = createRelationshipCounts();
    const pairStates = new Map();

    for (const pair of pairs) {

      budget.consume();

      const r1 = objectRadii === null
        ? radius
        : objectRadii[pair.indexA];

      const r2 = objectRadii === null
        ? radius
        : objectRadii[pair.indexB];

      const relationship = classifyRelationship(
        pair.distance,
        r1,
        r2
      );

      counts[relationship]++;

      pairStates.set(pair.id, {

        pairId: pair.id,
        objectA: pair.objectA,
        objectB: pair.objectB,

        distance: pair.distance,

        radiusA: r1,
        radiusB: r2,

        relationship
      });
    }

    const classifiedPairs =
      Object.values(counts).reduce(
        (sum, value) => sum + value,
        0
      );

    if (classifiedPairs !== pairs.length) {
      throw new Error(
        "Configuration classification failure."
      );
    }

    return {
      radius,
      pairCount: pairs.length,
      relationshipCounts: counts,
      pairStates
    };
  }

  function detectPairTransitions(
    previous,
    current
  ) {

    const transitions = [];

    if (previous.pairStates.size !==
        current.pairStates.size) {
      throw new Error(
        "Configuration pair registry mismatch."
      );
    }

    for (const [pairId, oldState]
         of previous.pairStates) {

      const newState =
        current.pairStates.get(pairId);

      if (!newState) {
        throw new Error(
          "Missing pair state: " + pairId
        );
      }

      if (oldState.relationship ===
          newState.relationship) {
        continue;
      }

      transitions.push({

        pairId,

        objectA: oldState.objectA,
        objectB: oldState.objectB,

        fromRadius: previous.radius,
        toRadius: current.radius,

        radiusABefore: oldState.radiusA,
        radiusBBefore: oldState.radiusB,

        radiusAAfter: newState.radiusA,
        radiusBAfter: newState.radiusB,

        relationshipBefore:
          oldState.relationship,

        relationshipAfter:
          newState.relationship,

        transitionType:
          oldState.relationship +
          " -> " +
          newState.relationship,

        distance: newState.distance,

        eventType: "PAIR_TRANSITION",

        investigationStatus: "PENDING"
      });
    }

    return transitions;
  }

  function analyzeTransitionInterval(
    previous,
    current,
    transitions
  ) {

    const deltaRadius =
      Math.abs(
        current.radius - previous.radius
      );

    const transitionTypes = {};

    for (const event of transitions) {

      const type = event.transitionType;

      transitionTypes[type] =
        (transitionTypes[type] || 0) + 1;
    }

    return {

      fromRadius: previous.radius,
      toRadius: current.radius,

      deltaRadius,

      affectedPairs: transitions.length,

      transitionTypes,

      transitions,

      sensitivity: deltaRadius > 0
        ? transitions.length / deltaRadius
        : null,

      sensitivityClassification:
        "SAMPLE_DEPENDENT",

      refinementRequired:
        transitions.length > 0,

      concentratedTransitions:
        transitions.length > 1,

      investigationStatus:
        transitions.length > 0
          ? "PENDING"
          : "NO_TRANSITION"
    };
  }
  /*
   * BLOCK 04
   * Adaptive Investigation Engine
   */

  function investigateThreshold(
    pair,
    threshold,
    budget
  ) {

    const radius = threshold.radius;

    const offset = Math.max(
      LIMITS.minRadiusStep,
      tolerance(radius, pair.distance) * 10
    );

    const beforeRadius = radius - offset;
    const afterRadius = radius + offset;

    if (beforeRadius <= 0) {
      return {
        thresholdId: threshold.id,
        pairId: pair.id,
        investigationStatus: "UNRESOLVED",
        reason: "Invalid lower investigation radius."
      };
    }

    budget.consume(3);

    const before = classifyRelationship(
      pair.distance,
      beforeRadius,
      beforeRadius
    );

    const at = classifyRelationship(
      pair.distance,
      radius,
      radius
    );

    const after = classifyRelationship(
      pair.distance,
      afterRadius,
      afterRadius
    );

    const passed =
      before === threshold.relationshipBefore &&
      at === threshold.relationshipAt &&
      after === threshold.relationshipAfter;

    return {

      thresholdId: threshold.id,
      pairId: pair.id,

      objectA: pair.objectA,
      objectB: pair.objectB,

      criticalRadius: radius,

      observations: [
        {
          radius: beforeRadius,
          relationship: before
        },
        {
          radius,
          relationship: at
        },
        {
          radius: afterRadius,
          relationship: after
        }
      ],

      equation: threshold.equation,

      passed,

      investigationStatus: passed
        ? "INTERNALLY_CONFIRMED"
        : "DISCREPANCY_DETECTED",

      independentVerification: false
    };
  }

  function refineTransitionInterval(
    pair,
    fromRadius,
    toRadius,
    budget,
    depth = 0
  ) {

    if (!Number.isFinite(fromRadius) ||
        !Number.isFinite(toRadius) ||
        fromRadius <= 0 ||
        toRadius <= fromRadius) {

      throw new Error(
        "Invalid refinement interval."
      );
    }

    budget.consume(2);

    const before = classifyRelationship(
      pair.distance,
      fromRadius,
      fromRadius
    );

    const after = classifyRelationship(
      pair.distance,
      toRadius,
      toRadius
    );

    const width = toRadius - fromRadius;

    const result = {

      pairId: pair.id,

      fromRadius,
      toRadius,

      intervalWidth: width,

      relationshipBefore: before,
      relationshipAfter: after,

      refinementDepth: depth
    };

    if (before === after) {

      return [{
        ...result,
        investigationStatus:
          "NO_ENDPOINT_TRANSITION"
      }];
    }

    if (width <= LIMITS.minRadiusStep) {

      return [{
        ...result,
        investigationStatus:
          "RESOLUTION_REACHED"
      }];
    }

    if (depth >= LIMITS.maxRefinementDepth) {

      return [{
        ...result,
        investigationStatus:
          "DEPTH_LIMIT_REACHED"
      }];
    }

    const midpoint =
      fromRadius + width / 2;

    budget.consume();

    const middle = classifyRelationship(
      pair.distance,
      midpoint,
      midpoint
    );

    const findings = [];

    if (before !== middle) {

      findings.push(
        ...refineTransitionInterval(
          pair,
          fromRadius,
          midpoint,
          budget,
          depth + 1
        )
      );
    }

    if (middle !== after) {

      findings.push(
        ...refineTransitionInterval(
          pair,
          midpoint,
          toRadius,
          budget,
          depth + 1
        )
      );
    }

    return findings;
  }

  function createInvestigationQueue(
    thresholds,
    transitionIntervals
  ) {

    const queue = [];

    for (const threshold of thresholds) {

      queue.push({

        type: "ANALYTICAL_THRESHOLD",

        priority: 1,

        pairId: threshold.pairId,

        threshold,

        investigationStatus: "PENDING"
      });
    }

    for (const interval of transitionIntervals) {

      for (const event of interval.transitions) {

        queue.push({

          type: "ADAPTIVE_REFINEMENT",

          priority:
            interval.concentratedTransitions
              ? 2
              : 3,

          pairId: event.pairId,

          fromRadius: event.fromRadius,
          toRadius: event.toRadius,

          transitionType:
            event.transitionType,

          investigationStatus: "PENDING"
        });
      }
    }

    queue.sort(
      (a, b) => a.priority - b.priority
    );

    return queue;
  }

  function executeFollowUpInvestigations(
    pairs,
    queue,
    budget
  ) {

    const registry = new Map(
      pairs.map(pair => [pair.id, pair])
    );

    const completed = [];
    const deferred = [];

    let attempted = 0;

    for (const task of queue) {

      if (attempted >=
          LIMITS.maxFollowUpInvestigations) {

        deferred.push({
          ...task,
          investigationStatus:
            "FOLLOW_UP_LIMIT_REACHED"
        });

        continue;
      }

      const requiredBudget =
        task.type === "ANALYTICAL_THRESHOLD"
          ? 3
          : 5 * (
              Math.pow(
                2,
                LIMITS.maxRefinementDepth + 1
              ) - 1
            );

      if (budget.getRemaining() <
          requiredBudget) {

        deferred.push({
          ...task,
          investigationStatus:
            "BUDGET_LIMIT_REACHED"
        });

        continue;
      }

      attempted++;

      const pair = registry.get(task.pairId);

      if (!pair) {

        completed.push({
          ...task,
          investigationStatus:
            "PAIR_NOT_FOUND"
        });

        continue;
      }

      if (task.type === "ANALYTICAL_THRESHOLD") {

        completed.push(
          investigateThreshold(
            pair,
            task.threshold,
            budget
          )
        );

      } else if (
        task.type === "ADAPTIVE_REFINEMENT"
      ) {

        const findings =
          refineTransitionInterval(
            pair,
            task.fromRadius,
            task.toRadius,
            budget
          );

        completed.push({

          type: task.type,

          pairId: task.pairId,

          transitionType:
            task.transitionType,

          findings,

          investigationStatus:
            "REFINEMENT_EXECUTED"
        });
      }
    }

    return {

      queuedInvestigations: queue.length,

      attemptedInvestigations: attempted,

      completedInvestigations:
        completed.length,

      deferredInvestigations:
        deferred.length,

      completed,
      deferred,

      evaluationsUsed: budget.getUsed(),

      evaluationsRemaining:
        budget.getRemaining(),

      queueExhausted:
        deferred.length === 0,

      independentVerification: false
    };
  }
  /*
   * BLOCK 05
   * Autonomous Investigation Controller
   */

  function validateInvestigationParameters(input) {

    const parameters = {
      count: input.count,
      scale: input.scale,
      angle: input.angle,
      rotation: input.rotation ?? 0,
      growth: input.growth ?? 1,
      radiusStart: input.radiusStart,
      radiusEnd: input.radiusEnd,
      radiusStep: input.radiusStep
    };

    const {
      count,
      radiusStart,
      radiusEnd,
      radiusStep
    } = parameters;
    if (![parameters.scale,
          parameters.angle,
          parameters.rotation,
          parameters.growth]
        .every(Number.isFinite)) {

      throw new Error(
        "Invalid geometry parameters."
      );
    }

    if (parameters.scale < 0.01 ||
        parameters.scale > 10 ||
        parameters.angle < 0 ||
        parameters.angle > 360 ||
        parameters.rotation < 0 ||
        parameters.rotation > 360 ||
        parameters.growth < 0.25 ||
        parameters.growth > 2) {

      throw new Error(
        "Geometry outside supported limits."
      );
    }

    if (!Number.isInteger(count) ||
        count < 2 ||
        count > LIMITS.maxObjects) {

      throw new Error("Invalid object count.");
    }

    if (![radiusStart, radiusEnd, radiusStep]
        .every(Number.isFinite)) {

      throw new Error("Invalid radius parameters.");
    }

    if (radiusStart < 0.01 ||
        radiusEnd > 10 ||
        radiusEnd < radiusStart ||
        radiusStep < LIMITS.minRadiusStep) {

      throw new Error(
        "Radius parameters outside supported limits."
      );
    }

    const configurations =
      Math.floor(
        (radiusEnd - radiusStart) /
        radiusStep + EPSILON
      ) + 1;

    const pairsPerConfiguration =
      count * (count - 1) / 2;

    const totalPairEvaluations =
      configurations * pairsPerConfiguration;

    if (configurations >
        LIMITS.maxConfigurations) {

      throw new Error(
        "Configuration limit exceeded."
      );
    }

    if (totalPairEvaluations >
        LIMITS.maxPairEvaluations) {

      throw new Error(
        "Initial sweep evaluation limit exceeded."
      );
    }

    return {

      ...parameters,

      configurations,

      pairsPerConfiguration,

      totalPairEvaluations
    };
  }

  function runInitialSweep(
    pairs,
    parameters,
    budget
  ) {

    const configurations = [];
    const transitionIntervals = [];

    let previous = null;
    let totalTransitions = 0;

    for (let i = 0;
         i < parameters.configurations;
         i++) {

      const radius = Number(
        (
          parameters.radiusStart +
          i * parameters.radiusStep
        ).toPrecision(15)
      );

      const current = evaluateConfiguration(
        pairs,
        radius,
        budget
      );

      configurations.push({

        index: i,

        radius: current.radius,

        pairCount: current.pairCount,

        relationshipCounts:
          current.relationshipCounts
      });

      if (previous !== null) {

        const transitions =
          detectPairTransitions(
            previous,
            current
          );

        if (transitions.length > 0) {

          totalTransitions +=
            transitions.length;

          transitionIntervals.push(

            analyzeTransitionInterval(
              previous,
              current,
              transitions
            )
          );
        }
      }

      previous = current;
    }

    return {

      configurations,

      transitionIntervals,

      totalTransitions,

      evaluatedConfigurations:
        configurations.length,

      initialPairEvaluations:
        configurations.length * pairs.length,

      firstSampleRadius:
        configurations[0].radius,

      lastSampleRadius:
        configurations[
          configurations.length - 1
        ].radius
    };
  }
  function analyzeThresholdCoverage(
    thresholds,
    configurations,
    budget
  ) {

    const results = [];

    let sampled = 0;
    let betweenSamples = 0;
    let beyondLastSample = 0;

    const lastRadius =
      configurations[
        configurations.length - 1
      ].radius;

    for (const threshold of thresholds) {

      const radius = threshold.radius;

      let low = 0;
      let high = configurations.length;

      // Binary search for the insertion point.

      while (low < high) {

        const middle =
          Math.floor((low + high) / 2);

        if (
          configurations[middle].radius < radius
        ) {

          low = middle + 1;

        } else {

          high = middle;
        }
      }

      // Only adjacent samples can be nearest
      // to the analytical threshold.

      const candidates = [];

      if (low < configurations.length) {

        candidates.push(
          configurations[low].radius
        );
      }

      if (low > 0) {

        candidates.push(
          configurations[low - 1].radius
        );
      }

      let observed = false;

      for (const candidate of candidates) {

        const difference =
          Math.abs(
            threshold.distance - 2 * candidate
          );

        const allowedTolerance =
          tolerance(
            threshold.distance,
            candidate,
            candidate
          );

        if (
          difference <= allowedTolerance
        ) {

          observed = true;
          break;
        }
      }

      let coverage;

      if (observed) {

        sampled++;

        coverage = "SAMPLED";

      } else if (radius > lastRadius) {

        beyondLastSample++;

        coverage = "BEYOND_LAST_SAMPLE";

      } else {

        betweenSamples++;

        coverage = "BETWEEN_SAMPLES";
      }

      results.push({

        ...threshold,

        sampled: observed,

        coverage
      });
    }

    return {

      thresholds: results,

      totalThresholdPairs:
        thresholds.length,

      sampledThresholdPairs:
        sampled,

      betweenSampleThresholdPairs:
        betweenSamples,

      beyondLastSampleThresholdPairs:
        beyondLastSample
    };
  }
  

  function executeInvestigation(input) {

    const startedAt =
      new Date().toISOString();

    const startTime = performance.now();

    const parameters =
      validateInvestigationParameters(input);

    const budget =
      createEvaluationBudget();

    const objects =
      generateGeometry(parameters);

    const pairs =
      generatePairRegistry(objects);

    const distanceVerification =
      summarizeDistanceVerification(pairs);

    const sweep =
      runInitialSweep(
        pairs,
        parameters,
        budget
      );

    const analyticalThresholds =
      registerAnalyticalThresholds(
        pairs,
        parameters.radiusStart,
        parameters.radiusEnd
      );

    const thresholdCoverage =
      analyzeThresholdCoverage(
        analyticalThresholds,
        sweep.configurations,
        budget
      );

    const queue =
      createInvestigationQueue(
        thresholdCoverage.thresholds,
        sweep.transitionIntervals
      );

    const followUp =
      executeFollowUpInvestigations(
        pairs,
        queue,
        budget
      );

    const elapsed =
      performance.now() - startTime;

    return {

      platform: "CipherGrid",

      module: MODULE,

      version: VERSION,

      investigationId:
        "ADI-" + crypto.randomUUID(),

      startedAt,

      completedAt:
        new Date().toISOString(),

      researchDomain:
        "MATHEMATICAL",

      parameters,

      objects,

      pairs,

      distanceVerification,

      sweep,

      thresholdCoverage,

      followUp,

      performance: {

        computationMs: elapsed,

        initialPairEvaluations:
          sweep.initialPairEvaluations,

        totalBudgetedEvaluations:
          budget.getUsed(),

        remainingEvaluationBudget:
          budget.getRemaining(),

        distanceCalculations:
          pairs.length * 2
      },

      scientificVerification:
        "UNVERIFIED",

      physicalValidation: false,

      noveltyEstablished: false,

      independentVerification: false
    };
  }
  /*
   * BLOCK 06
   * Scientific Intelligence
   */

  function analyzeRelationshipRanges(configurations) {

    return RELATIONSHIPS.map(name => {

      let minimum = Infinity;
      let maximum = -Infinity;

      let minimumRadius = null;
      let maximumRadius = null;

      let increasing = false;
      let decreasing = false;
      let previous = null;

      for (const configuration of configurations) {

        const value =
          configuration.relationshipCounts[name];

        if (value < minimum) {

          minimum = value;
          minimumRadius = configuration.radius;
        }

        if (value > maximum) {

          maximum = value;
          maximumRadius = configuration.radius;
        }

        if (previous !== null) {

          if (value > previous) increasing = true;

          if (value < previous) decreasing = true;
        }

        previous = value;
      }

      const behavior =

        !increasing && !decreasing
          ? "CONSTANT"

          : increasing && decreasing
            ? "NON_MONOTONIC"

            : increasing
              ? "NON_DECREASING"

              : "NON_INCREASING";

      return {

        relationship: name,

        minimum,
        maximum,

        minimumRadius,
        maximumRadius,

        variation: maximum - minimum,

        invariant: minimum === maximum,

        behavior,

        observations: configurations.length,

        scope: "SAMPLED_CONFIGURATIONS"
      };
    });
  }

  function detectInvariants(result, ranges) {

    const invariants = [

      {

        name: "Object Count",

        value: result.objects.length,

        type: "FIXED_PARAMETER",

        scope: "CURRENT_INVESTIGATION"
      },

      {

        name: "Unique Pair Count",

        value: result.pairs.length,

        equation: "N * (N - 1) / 2",

        type: "COMBINATORIAL_INVARIANT",

        scope: "CURRENT_INVESTIGATION"
      }
    ];

    for (const range of ranges) {

      if (!range.invariant) continue;

      invariants.push({

        name: range.relationship,

        value: range.minimum,

        type: "OBSERVED_INVARIANT",

        scope: "SAMPLED_CONFIGURATIONS",

        observations: range.observations,

        radiusStart:
          result.sweep.firstSampleRadius,

        radiusEnd:
          result.sweep.lastSampleRadius
      });
    }

    return invariants;
  }

  function analyzeThresholdConcentration(thresholds) {

    const groups = [];

    const sorted = [...thresholds].sort(
      (a, b) => a.radius - b.radius
    );

    for (const threshold of sorted) {

      const last = groups[groups.length - 1];

      if (

        last &&

        Math.abs(last.radius - threshold.radius) <=

          tolerance(last.radius, threshold.radius)

      ) {

        last.pairs.push(threshold.pairId);

        last.affectedPairs++;

      } else {

        groups.push({

          radius: threshold.radius,

          affectedPairs: 1,

          pairs: [threshold.pairId]
        });
      }
    }

    const maximumAffectedPairs = groups.reduce(

      (maximum, group) => Math.max(
        maximum,
        group.affectedPairs
      ),

      0
    );

    return {

      totalThresholdPairs: thresholds.length,

      distinctThresholdGroups: groups.length,

      maximumAffectedPairs,

      concentratedGroups: groups.filter(
        group => group.affectedPairs > 1
      ),

      groups,

      groupingMethod: "NUMERICAL_TOLERANCE",

      exactEqualityProven: false
    };
  }

  function analyzeSensitivity(intervals) {

    let highestSensitivity = null;

    let maximumAffectedPairs = 0;

    for (const interval of intervals) {

      if (Number.isFinite(interval.sensitivity)) {

        highestSensitivity =
          highestSensitivity === null

            ? interval.sensitivity

            : Math.max(
                highestSensitivity,
                interval.sensitivity
              );
      }

      maximumAffectedPairs = Math.max(

        maximumAffectedPairs,

        interval.affectedPairs
      );
    }

    return {

      highestSensitivity,

      highestSensitivityIntervals:

        highestSensitivity === null

          ? []

          : intervals.filter(interval =>

              Number.isFinite(interval.sensitivity) &&

              Math.abs(
                interval.sensitivity -
                highestSensitivity
              ) <= tolerance(
                interval.sensitivity,
                highestSensitivity
              )
            ),

      maximumAffectedPairs,

      concentratedIntervals: intervals.filter(
        interval => interval.affectedPairs > 1
      ),

      classification: "SAMPLE_DEPENDENT",

      physicalSensitivityEstablished: false
    };
  }

  /*
   * BLOCK 06 — PART A COMPLETE
   */
  /*
   * BLOCK 06 — PART B
   * Anomaly and Investigation Intelligence
   */

  function detectScientificAnomalies(result, ranges) {

    const anomalies = [];

    for (const configuration
         of result.sweep.configurations) {

      const total = Object.values(
        configuration.relationshipCounts
      ).reduce((sum, value) => sum + value, 0);

      if (total !== result.pairs.length) {

        anomalies.push({

          type: "PAIR_COUNT_DISCREPANCY",

          severity: "CRITICAL",

          radius: configuration.radius,

          expected: result.pairs.length,

          actual: total
        });
      }
    }

    if (!result.distanceVerification.integrity) {

      anomalies.push({

        type: "DISTANCE_VERIFICATION_FAILURE",

        severity: "CRITICAL",

        failedPairs:
          result.distanceVerification.failed
      });
    }

    const intersection = ranges.find(
      range => range.relationship === "Intersection"
    );

    const separation = ranges.find(
      range => range.relationship === "Separation"
    );

    if (

      intersection &&

      (
        intersection.behavior === "NON_INCREASING" ||
        intersection.behavior === "NON_MONOTONIC"
      )

    ) {

      anomalies.push({

        type: "UNEXPECTED_INTERSECTION_BEHAVIOR",

        severity: "REVIEW_REQUIRED",

        behavior: intersection.behavior
      });
    }

    if (

      separation &&

      (
        separation.behavior === "NON_DECREASING" ||
        separation.behavior === "NON_MONOTONIC"
      )

    ) {

      anomalies.push({

        type: "UNEXPECTED_SEPARATION_BEHAVIOR",

        severity: "REVIEW_REQUIRED",

        behavior: separation.behavior
      });
    }

    for (const item of result.followUp.completed) {

      if (

        item.investigationStatus ===
          "DISCREPANCY_DETECTED" ||

        item.investigationStatus ===
          "PAIR_NOT_FOUND"

      ) {

        anomalies.push({

          type: item.investigationStatus,

          severity: "REVIEW_REQUIRED",

          pairId: item.pairId,

          evidence: item
        });
      }
    }

    return anomalies;
  }

  function summarizeInvestigationStatus(result) {

    let confirmedThresholds = 0;

    const unresolved = [];

    for (const item of result.followUp.completed) {

      if (

        item.investigationStatus ===
          "INTERNALLY_CONFIRMED"

      ) {

        confirmedThresholds++;

      } else if (

        item.investigationStatus ===
          "REFINEMENT_EXECUTED"

      ) {

        for (const finding of item.findings) {

          if (

            finding.investigationStatus !==
              "RESOLUTION_REACHED"

          ) {

            unresolved.push(finding);
          }
        }

      } else {

        unresolved.push(item);
      }
    }

    for (const item of result.followUp.deferred) {

      unresolved.push(item);
    }

    return {

      confirmedThresholds,

      unresolvedCount: unresolved.length,

      unresolved,

      investigationStatus:

        unresolved.length === 0

          ? "INTERNAL_INVESTIGATION_COMPLETE"

          : "FURTHER_INVESTIGATION_REQUIRED",

      independentVerification: false
    };
  }

  function generateScientificIntelligence(result) {

    const relationshipRanges =
      analyzeRelationshipRanges(
        result.sweep.configurations
      );

    return {

      relationshipRanges,

      invariants:
        detectInvariants(
          result,
          relationshipRanges
        ),

      thresholdConcentration:
        analyzeThresholdConcentration(
          result.thresholdCoverage.thresholds
        ),

      sensitivity:
        analyzeSensitivity(
          result.sweep.transitionIntervals
        ),

      anomalies:
        detectScientificAnomalies(
          result,
          relationshipRanges
        ),

      investigationStatus:
        summarizeInvestigationStatus(result),

      scientificVerification: "UNVERIFIED",

      physicalValidation: false,

      noveltyEstablished: false
    };
  }

  /*
   * BLOCK 06 — PART B COMPLETE
   * END OF SCIENTIFIC INTELLIGENCE
   */
  /*
   * BLOCK 07
   * Scientific Evidence and Discovery Intelligence
   */

  function interpretDiscoveries(result, intelligence) {

    const discoveries = [];

    function addDiscovery(type, statement, evidence) {

      discoveries.push({

        id: "CG-D-" + crypto.randomUUID(),

        investigationId:
          result.investigationId,

        type,
        statement,
        evidence,

        domain: "MATHEMATICAL",

        evidenceOrigin: "CALCULATED",

        verification: "UNVERIFIED",

        physicalValidation: false,

        noveltyEstablished: false
      });
    }

    const coverage = result.thresholdCoverage;

    if (coverage.totalThresholdPairs > 0) {

      addDiscovery(

        "ANALYTICAL_THRESHOLD",

        "Analytical relationship thresholds detected.",

        {
          equation: "r = d / 2",

          totalThresholdPairs:
            coverage.totalThresholdPairs,

          internallyConfirmed:
            intelligence.investigationStatus
              .confirmedThresholds
        }
      );
    }

    if (coverage.betweenSampleThresholdPairs > 0) {

      addDiscovery(

        "SAMPLING_RESOLUTION",

        "Analytical thresholds exist between sampled configurations.",

        {
          betweenSampleThresholdPairs:
            coverage.betweenSampleThresholdPairs,

          radiusStep:
            result.parameters.radiusStep
        }
      );
    }

    for (const invariant
         of intelligence.invariants) {

      addDiscovery(

        "INVARIANT",

        invariant.name +
          " remained fixed within its stated scope.",

        invariant
      );
    }

    for (const group of intelligence
         .thresholdConcentration.concentratedGroups) {

      addDiscovery(

        "THRESHOLD_CONCENTRATION",

        "Multiple pair thresholds agree within numerical tolerance.",

        group
      );
    }

    for (const interval of intelligence
         .sensitivity.concentratedIntervals) {

      addDiscovery(

        "TRANSITION_CONCENTRATION",

        "Multiple individual pair transitions occurred within one sampled interval.",

        {
          fromRadius: interval.fromRadius,

          toRadius: interval.toRadius,

          affectedPairs:
            interval.affectedPairs,

          pairIds: interval.transitions.map(
            event => event.pairId
          ),

          sensitivity:
            interval.sensitivity,

          classification:
            "SAMPLE_DEPENDENT"
        }
      );
    }

    for (const anomaly
         of intelligence.anomalies) {

      addDiscovery(

        "ANOMALY",

        "A computational observation requires further review.",

        anomaly
      );
    }

    return discoveries;
  }

  function generateHypotheses(result, intelligence) {

    const hypotheses = [];

    function addHypothesis(
      type,
      statement,
      proposedTest,
      acceptanceCriterion
    ) {

      hypotheses.push({

        id: "CG-H-" + crypto.randomUUID(),

        investigationId:
          result.investigationId,

        type,
        statement,
        proposedTest,
        acceptanceCriterion,

        domain: "MATHEMATICAL",

        evidenceOrigin: "HYPOTHESIS",

        status: "UNTESTED"
      });
    }

    addHypothesis(

      "UNIFORM_SCALING",

      "Uniform geometric scaling preserves corresponding circle relationships when radii are scaled proportionally.",

      "Repeat the investigation using twice the geometric scale and twice every radius parameter.",

      "Corresponding pair classifications agree within the supported numerical tolerance."
    );

    addHypothesis(

      "ANGULAR_REFLECTION",

      "Complementary angular increments produce equivalent pair distances under reflection.",

      "Compare the current angular increment with 360 degrees minus that increment.",

      "All corresponding pair distances agree within numerical tolerance."
    );

    if (
      intelligence.thresholdConcentration
        .maximumAffectedPairs > 1
    ) {

      addHypothesis(

        "THRESHOLD_EQUALITY",

        "Numerically grouped thresholds may represent exact mathematical equality.",

        "Evaluate the corresponding distance equations using symbolic mathematics.",

        "Exact equality is established symbolically or the thresholds are distinguished."
      );
    }

    if (
      intelligence.sensitivity
        .concentratedIntervals.length > 0
    ) {

      addHypothesis(

        "TRANSITION_RESOLUTION",

        "Concentrated sampled transitions may contain distinct analytical events.",

        "Compare the analytical thresholds of affected pairs and refine the corresponding intervals.",

        "Each distinct threshold is identified or its unresolved status is preserved."
      );
    }

    if (intelligence.anomalies.length > 0) {

      addHypothesis(

        "COMPUTATIONAL_DISCREPANCY",

        "Detected anomalies may arise from numerical precision, implementation errors or unsupported assumptions.",

        "Reproduce affected calculations using an independent computational implementation.",

        "The discrepancy is explained, reproduced or explicitly remains unresolved."
      );
    }

    return hypotheses;
  }

  function getScientificBoundaries() {

    return [

      "Geometry uses abstract coordinate units.",

      "Current investigations use uniform circle radii.",

      "Observed invariants apply only to their stated scope.",

      "Numerical agreement does not establish exact symbolic equality.",

      "Dual-formula comparison is not independent computational verification.",

      "Sample-dependent sensitivity is not physical sensitivity.",

      "Adaptive refinement is subject to computational limits.",

      "Deferred investigations remain unresolved.",

      "Physical behavior has not been experimentally validated.",

      "Mathematical novelty has not been established."
    ];
  }

  function createScientificEvidence(result) {

    return {

      evidenceId:
        "CG-EV-" + crypto.randomUUID(),

      investigationId:
        result.investigationId,

      timestamp:
        new Date().toISOString(),

      origin: "CALCULATED",

      engine: "JAVASCRIPT",

      module: MODULE,

      version: VERSION,

      verification: "UNVERIFIED",

      parameters: {
        ...result.parameters
      },

      equations: [

        {
          name: "Radial Distance",
          expression: "R = s * i^(g/2)"
        },

        {
          name: "Cartesian Distance",
          expression: "d = sqrt(dx^2 + dy^2)"
        },

        {
          name: "Stable Law of Cosines",
          expression:
            "d^2 = (a-b)^2 + 4ab*sin(theta/2)^2"
        },

        {
          name: "Unique Pair Count",
          expression: "N * (N - 1) / 2"
        },

        {
          name: "Critical Uniform Radius",
          expression: "r = d / 2"
        }
      ],

      numericalTolerance: EPSILON,

      distanceVerification:
        result.distanceVerification,

      computationalPerformance:
        result.performance,

      scientificBoundaries:
        getScientificBoundaries(),

      independentVerification: false,

      physicalValidation: false,

      noveltyEstablished: false
    };
  }

  function enrichScientificResult(result) {

    const intelligence =
      generateScientificIntelligence(result);

    return {

      ...result,

      intelligence,

      discoveries:
        interpretDiscoveries(
          result,
          intelligence
        ),

      hypotheses:
        generateHypotheses(
          result,
          intelligence
        ),

      evidence:
        createScientificEvidence(result),

      scientificBoundaries:
        getScientificBoundaries()
    };
  }
  /*
   * BLOCK 08
   * Scientific Data Standard Integration
   */

  function createResearchRecord(result) {

    const sds = globalThis.CGSDS;

    if (!sds ||
        typeof sds.createResearchRecord !== "function") {

      throw new Error(
        "CG-SDS dependency is unavailable."
      );
    }

    if (!result.intelligence || !result.evidence) {

      throw new Error(
        "Scientific result enrichment required."
      );
    }

    const record = sds.createResearchRecord({

      title: "Adaptive Geometry Investigation",

      module: MODULE,

      domain: "MATHEMATICAL",

      description:
        "Uniform-radius geometry investigation with automatic threshold analysis and adaptive refinement."
    });

    record.geometry.family = "G03";

    record.geometry.coordinateSystem =
      "CARTESIAN";

    record.geometry.coordinateUnit = null;

    record.geometry.dimensions = 2;

    record.geometry.parameters = {
      ...result.parameters
    };

    record.geometry.objects =
      result.objects;

    record.geometry.relationships =
      result.pairs;

    record.geometry.metrics = {

      objectCount:
        result.objects.length,

      pairCount:
        result.pairs.length,

      evaluatedConfigurations:
        result.sweep.evaluatedConfigurations,

      totalTransitions:
        result.sweep.totalTransitions
    };

    record.mathematics.equations =
      result.evidence.equations;

    record.mathematics.constants = [

      {
        name: "Numerical Tolerance Factor",
        symbol: "EPSILON",
        value: EPSILON
      }
    ];

    record.mathematics.variables = [

      {
        name: "Geometric Scale",
        symbol: "s",
        value: result.parameters.scale
      },

      {
        name: "Angular Increment",
        symbol: "theta",
        value: result.parameters.angle,
        unit: "degree"
      },

      {
        name: "Growth Exponent",
        symbol: "g",
        value: result.parameters.growth
      },

      {
        name: "Circle Radius",
        symbol: "r",
        minimum: result.parameters.radiusStart,
        maximum: result.parameters.radiusEnd,
        step: result.parameters.radiusStep
      }
    ];

    record.mathematics.constraints =
      result.scientificBoundaries;

    record.mathematics.invariants =
      result.intelligence.invariants;

    record.mathematics.thresholds =
      result.thresholdCoverage.thresholds;

    record.mathematics.results = [

      {
        type: "RELATIONSHIP_RANGES",
        data:
          result.intelligence.relationshipRanges
      },

      {
        type: "THRESHOLD_CONCENTRATION",
        data:
          result.intelligence.thresholdConcentration
      },

      {
        type: "SENSITIVITY_ANALYSIS",
        data:
          result.intelligence.sensitivity
      }
    ];

    record.discoveries =
      result.discoveries;

    record.hypotheses =
      result.hypotheses;

    record.verification.status =
      "UNVERIFIED";

    record.verification.comparisons.push({

      type: "DUAL_FORMULA_COMPARISON",

      ...result.distanceVerification
    });

    record.verification.validationResults.push({

      type: "INTERNAL_ANOMALY_SCREENING",

      anomalies:
        result.intelligence.anomalies,

      independentVerification: false
    });

    const evidence = sds.createEvidence({

      origin: "CALCULATED",

      verification: "UNVERIFIED",

      engine: "JAVASCRIPT",

      source: result.investigationId,

      assumptions:
        result.scientificBoundaries,

      references: []
    });

    evidence.details = result.evidence;

    record.evidence.push(evidence);

    record.computationalRuns.push({

      investigationId:
        result.investigationId,

      engine: "JAVASCRIPT",

      module: MODULE,

      version: VERSION,

      startedAt:
        result.startedAt,

      completedAt:
        result.completedAt,

      parameters:
        result.parameters,

      performance:
        result.performance,

      investigationStatus:
        result.intelligence
          .investigationStatus
          .investigationStatus
    });

    record.adiAnalysis = {

      engineVersion: VERSION,

      investigationId:
        result.investigationId,

      sweep:
        result.sweep,

      thresholdCoverage:
        result.thresholdCoverage,

      followUp:
        result.followUp,

      intelligence:
        result.intelligence,

      scientificBoundaries:
        result.scientificBoundaries,

      physicalValidation: false,

      noveltyEstablished: false
    };

    sds.addHistory(

      record,

      "ADI_INVESTIGATION_COMPLETED",

      {

        investigationId:
          result.investigationId,

        engineVersion: VERSION,

        discoveries:
          result.discoveries.length,

        hypotheses:
          result.hypotheses.length,

        unresolvedInvestigations:
          result.intelligence
            .investigationStatus
            .unresolvedCount
      }
    );

    const validation =
      sds.validateResearchRecord(record);

    return {

      record,

      validation,

      standard: "CG-SDS",

      independentVerification: false
    };
  }
  /*
   * BLOCK 09
   * Public Engine API
   */

  function run(input) {

    const result =
      executeInvestigation(input);

    return enrichScientificResult(result);
  }

  function runResearch(input) {

    const result = run(input);

    const research =
      createResearchRecord(result);

    return {

      result,

      record: research.record,

      validation: research.validation,

      independentVerification: false
    };
  }

  function getEngineInfo() {

    return {

      platform: "CipherGrid",

      module: MODULE,

      version: VERSION,

      name:
        "Adaptive Discovery Intelligence",

      supportedGeometry: ["G03"],

      supportedSweep:
        "UNIFORM_RADIUS",

      researchDomain:
        "MATHEMATICAL",

      relationships:
        [...RELATIONSHIPS],

      limits: {
        ...LIMITS
      },

      capabilities: [

        "DUAL_FORMULA_COMPARISON",

        "INDIVIDUAL_PAIR_TRACKING",

        "ANALYTICAL_THRESHOLD_DETECTION",

        "ADAPTIVE_REFINEMENT",

        "AUTOMATIC_FOLLOW_UP",

        "INVARIANT_DETECTION",

        "THRESHOLD_CONCENTRATION",

        "SENSITIVITY_ANALYSIS",

        "ANOMALY_DETECTION",

        "HYPOTHESIS_GENERATION",

        "SCIENTIFIC_EVIDENCE",

        "CG_SDS_INTEGRATION"
      ],

      verificationLevel:
        "UNVERIFIED",

      independentVerification: false,

      physicalValidation: false
    };
  }

  return Object.freeze({

    VERSION,

    MODULE,

    getEngineInfo,

    getScientificBoundaries,

    validateInvestigationParameters,

    generateGeometry,

    generatePairRegistry,

    classifyRelationship,

    verifyDistance,

    createResearchRecord,

    run,

    runResearch
  });

})();

globalThis.CGADI = CGADI;

/*
 * END OF CG-ADI ENGINE
 * Version 0.2.0
 */