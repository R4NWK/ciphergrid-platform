"use strict";

// ============================================================
// CIPHERGRID ADAPTIVE REFINEMENT EVIDENCE EXPORTER
// Module: CG-ADI
// Version: 0.2.0
// Protocol: CG-SVP-02
// ============================================================

const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");
const os = require("node:os");

const VERSION = "0.2.0";
const MODULE = "CG-ADI";
const PROTOCOL = "CG-SVP-02";

const ENGINE_FILE = path.join(
    __dirname,
    "ciphergrid-adi-engine-v02.js"
);

const EVIDENCE_FILE = path.join(
    __dirname,
    "ciphergrid-adi-refinement-evidence-v02.json"
);

const MAX_PAIR_EVALUATIONS = 1000000;
const MAX_FOLLOW_UP_INVESTIGATIONS = 32;

function requireCondition(condition, message) {

    if (!condition) {
        throw new Error(message);
    }
}

function utcTimestamp() {

    return new Date().toISOString();
}

function calculateFileHash(filename) {

    return crypto
        .createHash("sha256")
        .update(fs.readFileSync(filename))
        .digest("hex");
}

function loadEngine() {

    requireCondition(
        fs.existsSync(ENGINE_FILE),
        "CG-ADI engine file not found."
    );

    if (!globalThis.crypto) {

        globalThis.crypto = crypto.webcrypto;
    }

    require(ENGINE_FILE);

    const engine = globalThis.CGADI;

    requireCondition(
        engine && typeof engine.run === "function",
        "CG-ADI engine interface unavailable."
    );

    requireCondition(
        engine.VERSION === VERSION,
        "CG-ADI engine version mismatch."
    );

    requireCondition(
        typeof engine.getEngineInfo === "function",
        "CG-ADI engine information unavailable."
    );

    return engine;
}

function createExecutionProvenance() {

    return {
        engine: "JAVASCRIPT",
        engineVersion: VERSION,
        engineFile: path.basename(ENGINE_FILE),
        engineSHA256: calculateFileHash(ENGINE_FILE),
        exporterSHA256: calculateFileHash(__filename),
        runtime: "NODE_JS",
        nodeVersion: process.version,
        operatingSystem: os.platform(),
        architecture: os.arch(),
        gitCommit: process.env.GITHUB_SHA || null,
        workflowRunId: process.env.GITHUB_RUN_ID || null,
        generatedAt: utcTimestamp()
    };
}

// ============================================================
// END BLOCK 01
// ============================================================
// ============================================================
// BLOCK 02
// Controlled Scientific Investigation Cases
// ============================================================

const INVESTIGATION_CASES = [

    {
        caseId: "ADI2-REF-C01",
        name: "Verified baseline geometry",
        objective: "Baseline pair and transition comparison",

        parameters: {
            count: 10,
            scale: 0.5,
            angle: 180,
            rotation: 0,
            growth: 1,
            radiusStart: 0.1,
            radiusEnd: 0.5,
            radiusStep: 0.01
        }
    },

    {
        caseId: "ADI2-REF-C02",
        name: "Controlled tangency transition",
        objective: "Isolate a known analytical threshold",

        parameters: {
            count: 2,
            scale: 0.5,
            angle: 180,
            rotation: 0,
            growth: 1,
            radiusStart: 0.24,
            radiusEnd: 0.26,
            radiusStep: 0.01
        }
    },

    {
        caseId: "ADI2-REF-C03",
        name: "Between-sample threshold",
        objective: "Investigate an unsampled analytical threshold",

        parameters: {
            count: 2,
            scale: 0.5,
            angle: 180,
            rotation: 0,
            growth: 1,
            radiusStart: 0.24,
            radiusEnd: 0.26,
            radiusStep: 0.02
        }
    },

    {
        caseId: "ADI2-REF-C04",
        name: "Fine-resolution investigation",
        objective: "Exercise minimum refinement resolution",

        parameters: {
            count: 2,
            scale: 0.5,
            angle: 180,
            rotation: 0,
            growth: 1,
            radiusStart: 0.249999,
            radiusEnd: 0.250001,
            radiusStep: 0.000001
        }
    },

    {
        caseId: "ADI2-REF-C05",
        name: "Maximum-depth investigation",
        objective: "Exercise unresolved refinement intervals",

        parameters: {
            count: 2,
            scale: 0.5,
            angle: 180,
            rotation: 0,
            growth: 1,
            radiusStart: 0.20,
            radiusEnd: 0.30,
            radiusStep: 0.10
        }
    },

    {
        caseId: "ADI2-REF-C06",
        name: "Golden-angle geometry",
        objective: "Evaluate non-collinear pair transitions",

        parameters: {
            count: 10,
            scale: 0.5,
            angle: 137.50776405003785,
            rotation: 0,
            growth: 1,
            radiusStart: 0.1,
            radiusEnd: 0.8,
            radiusStep: 0.01
        }
    },

    {
        caseId: "ADI2-REF-C07",
        name: "No-transition investigation",
        objective: "Verify stable separated geometry",

        parameters: {
            count: 2,
            scale: 0.5,
            angle: 180,
            rotation: 0,
            growth: 1,
            radiusStart: 0.01,
            radiusEnd: 0.10,
            radiusStep: 0.01
        }
    },

    {
        caseId: "ADI2-REF-C08",
        name: "Unaligned sweep endpoint",
        objective: "Exercise threshold beyond final sample",

        parameters: {
            count: 2,
            scale: 0.5,
            angle: 180,
            rotation: 0,
            growth: 1,
            radiusStart: 0.10,
            radiusEnd: 0.26,
            radiusStep: 0.10
        }
    },

    {
        caseId: "ADI2-REF-C09",
        name: "Extreme computational boundary",
        objective: "Exercise budget-driven investigation deferral",

        parameters: {
            count: 78,
            scale: 0.5,
            angle: 180,
            rotation: 0,
            growth: 1,
            radiusStart: 0.10,
            radiusEnd: 3.42,
            radiusStep: 0.01
        }
    }

];

// ============================================================
// END BLOCK 02
// ============================================================
// ============================================================
// BLOCK 03
// Engine Execution and Scientific Evidence Extraction
// ============================================================

function extractScientificEvidence(result) {

    requireCondition(
        result && typeof result === "object",
        "Invalid engine investigation result."
    );

    requireCondition(
        result.version === VERSION,
        "Investigation version mismatch."
    );

    requireCondition(
        Array.isArray(result.pairs),
        "Engine pair registry unavailable."
    );

    requireCondition(
        result.sweep &&
        Array.isArray(result.sweep.configurations) &&
        Array.isArray(result.sweep.transitionIntervals),
        "Engine sweep evidence unavailable."
    );

    requireCondition(
        result.followUp &&
        Array.isArray(result.followUp.completed) &&
        Array.isArray(result.followUp.deferred),
        "Engine follow-up evidence unavailable."
    );

    requireCondition(
        result.performance,
        "Engine performance evidence unavailable."
    );

    return {

        investigationId: result.investigationId,

        version: result.version,

        parameters: result.parameters,

        pairs: result.pairs.map(pair => ({

            id: pair.id,
            objectA: pair.objectA,
            objectB: pair.objectB,
            indexA: pair.indexA,
            indexB: pair.indexB,
            distance: pair.distance,
            criticalRadius: pair.criticalRadius

        })),

        distanceVerification:
            result.distanceVerification,

        sweep: {

            configurations:
                result.sweep.configurations,

            transitionIntervals:
                result.sweep.transitionIntervals,

            totalTransitions:
                result.sweep.totalTransitions,

            evaluatedConfigurations:
                result.sweep.evaluatedConfigurations,

            initialPairEvaluations:
                result.sweep.initialPairEvaluations,

            firstSampleRadius:
                result.sweep.firstSampleRadius,

            lastSampleRadius:
                result.sweep.lastSampleRadius

        },

        thresholdCoverage:
            result.thresholdCoverage,

        followUp:
            result.followUp,

        performance:
            result.performance,

        scientificVerification:
            result.scientificVerification,

        independentVerification:
            result.independentVerification,

        physicalValidation:
            result.physicalValidation,

        noveltyEstablished:
            result.noveltyEstablished

    };
}


function executeInvestigationCase(engine, testCase) {

    const startedAt = utcTimestamp();

    const started = process.hrtime.bigint();

    console.log(
        `RUNNING | ${testCase.caseId} | ${testCase.name}`
    );

    const result = engine.run({

        ...testCase.parameters

    });

    const evidence = extractScientificEvidence(
        result
    );

    const elapsedMs = Number(
        process.hrtime.bigint() - started
    ) / 1000000;

    const completedRefinements =
        evidence.followUp.completed.filter(

            investigation =>
                investigation.investigationStatus ===
                "REFINEMENT_EXECUTED"

        );

    const refinementFindings =
        completedRefinements.reduce(

            (total, investigation) =>

                total + (
                    Array.isArray(investigation.findings)
                        ? investigation.findings.length
                        : 0
                ),

            0

        );

    const summary = {

        pairCount:
            evidence.pairs.length,

        configurationCount:
            evidence.sweep.configurations.length,

        totalTransitions:
            evidence.sweep.totalTransitions,

        completedRefinements:
            completedRefinements.length,

        refinementFindings:
            refinementFindings,

        completedInvestigations:
            evidence.followUp.completedInvestigations,

        deferredInvestigations:
            evidence.followUp.deferredInvestigations,

        totalBudgetedEvaluations:
            evidence.performance.totalBudgetedEvaluations,

        remainingEvaluationBudget:
            evidence.performance.remainingEvaluationBudget,

        executionMs:
            elapsedMs

    };

    console.log(
        `CAPTURED | ${testCase.caseId} | ` +
        `Pairs: ${summary.pairCount} | ` +
        `Transitions: ${summary.totalTransitions} | ` +
        `Refinement findings: ${refinementFindings} | ` +
        `Evaluations: ${summary.totalBudgetedEvaluations}`
    );

    return {

        caseId: testCase.caseId,

        name: testCase.name,

        objective: testCase.objective,

        startedAt: startedAt,

        completedAt: utcTimestamp(),

        executionStatus: "COMPLETED",

        summary: summary,
        result: evidence

    };
}


function executeAllInvestigationCases(engine) {

    const cases = [];

    for (const testCase of INVESTIGATION_CASES) {

        cases.push(

            executeInvestigationCase(
                engine,
                testCase
            )

        );
    }

    requireCondition(
        cases.length === INVESTIGATION_CASES.length,
        "Incomplete investigation case execution."
    );

    return cases;
}

// ============================================================
// END BLOCK 03
// ============================================================
// ============================================================
// BLOCK 04
// Evidence Integrity and Investigation Coverage Validation
// ============================================================

function validateCaseEvidence(testCase) {

    const result = testCase.result;

    const parameters = result.parameters;
    const performance = result.performance;
    const followUp = result.followUp;

    const expectedPairs =
        parameters.count *
        (parameters.count - 1) / 2;

    requireCondition(
        result.pairs.length === expectedPairs,
        `${testCase.caseId}: Pair count mismatch.`
    );

    const pairIds = new Set(
        result.pairs.map(pair => pair.id)
    );

    requireCondition(
        pairIds.size === expectedPairs,
        `${testCase.caseId}: Duplicate pair identifiers.`
    );

    for (const pair of result.pairs) {

        requireCondition(
            Number.isFinite(pair.distance) &&
            pair.distance >= 0 &&
            Number.isFinite(pair.criticalRadius),
            `${testCase.caseId}: Invalid pair geometry.`
        );
    }

    const expectedInitialEvaluations =
        expectedPairs *
        result.sweep.configurations.length;

    requireCondition(
        performance.initialPairEvaluations ===
        expectedInitialEvaluations,
        `${testCase.caseId}: Initial evaluation mismatch.`
    );

    const used =
        performance.totalBudgetedEvaluations;

    const remaining =
        performance.remainingEvaluationBudget;

    requireCondition(
        Number.isInteger(used) &&
        Number.isInteger(remaining) &&
        used >= expectedInitialEvaluations &&
        used <= MAX_PAIR_EVALUATIONS &&
        remaining >= 0,
        `${testCase.caseId}: Invalid budget accounting.`
    );

    requireCondition(
        used + remaining === MAX_PAIR_EVALUATIONS,
        `${testCase.caseId}: Budget conservation failed.`
    );

    requireCondition(
        followUp.attemptedInvestigations <=
        MAX_FOLLOW_UP_INVESTIGATIONS,
        `${testCase.caseId}: Follow-up limit exceeded.`
    );

    requireCondition(
        followUp.completedInvestigations ===
        followUp.completed.length,
        `${testCase.caseId}: Completed count mismatch.`
    );

    requireCondition(
        followUp.deferredInvestigations ===
        followUp.deferred.length,
        `${testCase.caseId}: Deferred count mismatch.`
    );

    requireCondition(
        followUp.completed.length +
        followUp.deferred.length ===
        followUp.queuedInvestigations,
        `${testCase.caseId}: Queue accounting mismatch.`
    );

    let observedTransitions = 0;

    for (const interval of
        result.sweep.transitionIntervals) {

        observedTransitions +=
            interval.transitions.length;

        for (const transition of interval.transitions) {

            requireCondition(
                pairIds.has(transition.pairId),
                `${testCase.caseId}: Unknown transition pair.`
            );
        }
    }

    requireCondition(
        observedTransitions ===
        result.sweep.totalTransitions,
        `${testCase.caseId}: Transition count mismatch.`
    );

    return {

        caseId: testCase.caseId,

        structuralIntegrity: true,

        pairRegistryIntegrity: true,

        transitionRegistryIntegrity: true,

        budgetAccountingIntegrity: true,

        investigationQueueIntegrity: true

    };
}


function collectRefinementFindings(cases) {

    const findings = [];

    for (const testCase of cases) {

        for (const investigation of
            testCase.result.followUp.completed) {

            if (
                investigation.investigationStatus !==
                "REFINEMENT_EXECUTED"
            ) {
                continue;
            }

            requireCondition(
                Array.isArray(investigation.findings) &&
                investigation.findings.length > 0,
                "Missing completed refinement findings."
            );

            for (const finding of investigation.findings) {

                findings.push({

                    caseId: testCase.caseId,

                    pairId: investigation.pairId,

                    ...finding

                });
            }
        }
    }

    return findings;
}


function validateInvestigationCoverage(cases) {

    const integrity = cases.map(
        validateCaseEvidence
    );

    const caseRegistry = new Map(

        cases.map(testCase => [

            testCase.caseId,
            testCase

        ])

    );

    requireCondition(
        caseRegistry.size ===
        INVESTIGATION_CASES.length,
        "Missing or duplicate investigation cases."
    );

    const findings =
        collectRefinementFindings(cases);

    const depthLimited = findings.filter(

        finding =>
            finding.investigationStatus ===
            "DEPTH_LIMIT_REACHED"

    );

    const resolutionReached = findings.filter(

        finding =>
            finding.investigationStatus ===
            "RESOLUTION_REACHED"

    );

    const stableCase =
        caseRegistry.get("ADI2-REF-C07");

    const boundaryCase =
        caseRegistry.get("ADI2-REF-C09");

    requireCondition(
        findings.length > 0,
        "No actual refinement findings captured."
    );

    requireCondition(
        depthLimited.length > 0,
        "Maximum-depth behavior was not exercised."
    );

    requireCondition(
        resolutionReached.length > 0,
        "Minimum-resolution behavior was not exercised."
    );

    requireCondition(
        stableCase.result.sweep.totalTransitions === 0,
        "Stable geometry produced unexpected transitions."
    );

    requireCondition(
        boundaryCase.result.performance
            .initialPairEvaluations === 999999,
        "Extreme computational boundary not exercised."
    );

    requireCondition(
        boundaryCase.result.followUp
            .deferredInvestigations > 0,
        "Budget-driven deferral was not exercised."
    );

    return {

        executedCases: cases.length,

        validatedCases: integrity.length,

        totalRefinementFindings:
            findings.length,

        depthLimitedFindings:
            depthLimited.length,

        resolutionReachedFindings:
            resolutionReached.length,

        stableGeometryExercised: true,

        extremeBudgetExercised: true,

        investigationDeferralExercised: true,

        structuralValidation: "PASS",

        independentScientificVerification: false,

        caseIntegrity: integrity

    };
}

// ============================================================
// END BLOCK 04
// ============================================================

