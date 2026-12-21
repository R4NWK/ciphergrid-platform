"use strict";

/*
 * CipherGrid Computational Boundary Verification
 * Module: CG-ADI
 * Version: 0.2.0
 *
 * BLOCK 01
 * Verification Infrastructure
 */

const assert = require("node:assert/strict");
const fs = require("node:fs");

require("./ciphergrid-adi-engine-v02.js");

const ENGINE = globalThis.CGADI;

const VERSION = "0.2.0";
const MODULE = "CG-ADI";

const EXPECTED_LIMITS = Object.freeze({
    maxObjects: 217,
    maxConfigurations: 1001,
    maxPairEvaluations: 1000000,
    maxRefinementDepth: 6,
    maxFollowUpInvestigations: 32,
    minRadiusStep: 0.000001
});

const BASELINE = Object.freeze({
    count: 10,
    scale: 0.5,
    angle: 180,
    rotation: 0,
    growth: 1,
    radiusStart: 0.1,
    radiusEnd: 0.5,
    radiusStep: 0.01
});

const tests = [];
const results = [];

function registerTest(id, name, execute) {

    assert.equal(typeof execute, "function");

    assert.ok(
        !tests.some(test => test.id === id),
        `Duplicate test identifier: ${id}`
    );

    tests.push({
        id,
        name,
        execute
    });
}

function assertNear(actual, expected, tolerance = 1e-9) {

    assert.ok(Number.isFinite(actual));
    assert.ok(Number.isFinite(expected));

    assert.ok(
        Math.abs(actual - expected) <= tolerance,
        `Expected ${expected}, received ${actual}`
    );
}

function requireEngine() {

    assert.ok(
        ENGINE,
        "CG-ADI engine unavailable."
    );

    assert.equal(
        ENGINE.VERSION,
        VERSION
    );

    assert.equal(
        ENGINE.MODULE,
        MODULE
    );

    return ENGINE;
}

function createParameters(overrides = {}) {

    return {
        ...BASELINE,
        ...overrides
    };
}

function verifyBudgetAccounting(result) {

    const performance = result.performance;

    assert.ok(
        Number.isInteger(
            performance.totalBudgetedEvaluations
        )
    );

    assert.ok(
        performance.totalBudgetedEvaluations >=
        performance.initialPairEvaluations
    );

    assert.ok(
        performance.totalBudgetedEvaluations <=
        EXPECTED_LIMITS.maxPairEvaluations
    );

    assert.ok(
        performance.remainingEvaluationBudget >= 0
    );

    assert.equal(
        performance.totalBudgetedEvaluations +
        performance.remainingEvaluationBudget,
        EXPECTED_LIMITS.maxPairEvaluations
    );

    return {
        initialEvaluations:
            performance.initialPairEvaluations,

        totalEvaluations:
            performance.totalBudgetedEvaluations,

        remainingBudget:
            performance.remainingEvaluationBudget,

        maximumBudget:
            EXPECTED_LIMITS.maxPairEvaluations,

        budgetIntegrity: true
    };
}

// END OF BLOCK 01
/*
 * BLOCK 02
 * Computational Limit Enforcement
 */

registerTest(
    "ADI2-B01",
    "Engine computational limit integrity",
    () => {

        const engine = requireEngine();

        const info = engine.getEngineInfo();

        for (const [name, expected] of
            Object.entries(EXPECTED_LIMITS)) {

            assert.equal(
                info.limits[name],
                expected,
                `Unexpected limit: ${name}`
            );
        }

        return {
            limitsVerified:
                Object.keys(EXPECTED_LIMITS).length,

            limits: info.limits
        };
    }
);


registerTest(
    "ADI2-B02",
    "Maximum object count enforcement",
    () => {

        const engine = requireEngine();

        const accepted =
            engine.validateInvestigationParameters(
                createParameters({
                    count: 217,
                    radiusStart: 0.1,
                    radiusEnd: 0.2,
                    radiusStep: 0.1
                })
            );

        assert.equal(
            accepted.pairsPerConfiguration,
            23436
        );

        assert.throws(() => {

            engine.validateInvestigationParameters(
                createParameters({
                    count: 218
                })
            );
        });

        return {
            maximumAcceptedObjects: 217,
            rejectedObjects: 218,
            uniquePairs: 23436,
            limitEnforced: true
        };
    }
);


registerTest(
    "ADI2-B03",
    "Maximum configuration count enforcement",
    () => {

        const engine = requireEngine();

        const accepted =
            engine.validateInvestigationParameters(
                createParameters({
                    count: 2,
                    radiusStart: 0.1,
                    radiusEnd: 1.1,
                    radiusStep: 0.001
                })
            );

        assert.equal(
            accepted.configurations,
            1001
        );

        assert.throws(() => {

            engine.validateInvestigationParameters(
                createParameters({
                    count: 2,
                    radiusStart: 0.1,
                    radiusEnd: 1.101,
                    radiusStep: 0.001
                })
            );
        });

        return {
            maximumAcceptedConfigurations: 1001,
            rejectedConfigurations: 1002,
            limitEnforced: true
        };
    }
);


registerTest(
    "ADI2-B04",
    "Near-budget workload acceptance",
    () => {

        const engine = requireEngine();

        const accepted =
            engine.validateInvestigationParameters(
                createParameters({
                    count: 200,
                    radiusStart: 0.1,
                    radiusEnd: 0.59,
                    radiusStep: 0.01
                })
            );

        assert.equal(
            accepted.pairsPerConfiguration,
            19900
        );

        assert.equal(
            accepted.configurations,
            50
        );

        assert.equal(
            accepted.totalPairEvaluations,
            995000
        );

        assert.throws(() => {

            engine.validateInvestigationParameters(
                createParameters({
                    count: 200,
                    radiusStart: 0.1,
                    radiusEnd: 0.6,
                    radiusStep: 0.01
                })
            );
        });

        return {
            acceptedEvaluations: 995000,
            rejectedEvaluations: 1014900,
            maximumBudget: 1000000,
            limitEnforced: true
        };
    }
);

// END OF BLOCK 02
/*
 * BLOCK 03
 * Maximum-Budget Stress Testing
 */

registerTest(
    "ADI2-B05",
    "Near-maximum computational execution",
    () => {

        const engine = requireEngine();

        const parameters = createParameters({
            count: 200,
            scale: 10,
            angle: 137.50776405003785,
            radiusStart: 0.01,
            radiusEnd: 0.059,
            radiusStep: 0.001
        });

        const started = performance.now();

        const result = engine.run(parameters);

        const elapsedMs =
            performance.now() - started;

        assert.equal(
            result.objects.length,
            200
        );

        assert.equal(
            result.pairs.length,
            19900
        );

        assert.equal(
            result.sweep.evaluatedConfigurations,
            50
        );

        assert.equal(
            result.performance.initialPairEvaluations,
            995000
        );

        for (const configuration of
            result.sweep.configurations) {

            const total = Object.values(
                configuration.relationshipCounts
            ).reduce(
                (sum, value) => sum + value,
                0
            );

            assert.equal(total, 19900);

            assert.equal(
                configuration.relationshipCounts.Separation,
                19900
            );
        }

        const budget =
            verifyBudgetAccounting(result);

        return {
            objects: result.objects.length,

            uniquePairs: result.pairs.length,

            configurations:
                result.sweep.evaluatedConfigurations,

            ...budget,

            budgetUtilizationPercent:
                budget.totalEvaluations /
                budget.maximumBudget * 100,

            elapsedMs,

            evaluationsPerSecond:
                budget.totalEvaluations /
                (elapsedMs / 1000),

            relationshipIntegrity: true
        };
    }
);


registerTest(
    "ADI2-B06",
    "Excessive workload execution rejection",
    () => {

        const engine = requireEngine();

        const parameters = createParameters({
            count: 200,
            radiusStart: 0.1,
            radiusEnd: 0.6,
            radiusStep: 0.01
        });

        assert.throws(() => {

            engine.run(parameters);

        });

        return {
            requestedEvaluations: 1014900,

            maximumBudget: 1000000,

            excessEvaluations: 14900,

            excessiveWorkloadRejected: true
        };
    }
);


registerTest(
    "ADI2-B07",
    "Near-budget investigation accounting",
    () => {

        const engine = requireEngine();

        const parameters = createParameters({
            count: 200,
            scale: 0.5,
            angle: 180,
            radiusStart: 0.1,
            radiusEnd: 0.59,
            radiusStep: 0.01
        });

        const result = engine.run(parameters);

        const budget =
            verifyBudgetAccounting(result);

        assert.equal(
            budget.initialEvaluations,
            995000
        );

        assert.equal(
            result.followUp.completedInvestigations +
            result.followUp.deferredInvestigations,
            result.followUp.queuedInvestigations
        );

        return {
            ...budget,

            analyticalThresholds:
                result.thresholdCoverage.totalThresholdPairs,

            queuedInvestigations:
                result.followUp.queuedInvestigations,

            completedInvestigations:
                result.followUp.completedInvestigations,

            deferredInvestigations:
                result.followUp.deferredInvestigations,

            investigationStatus:
                result.intelligence.investigationStatus
                    .investigationStatus,

            budgetIntegrity: true
        };
    }
);

// END OF BLOCK 03
/*
 * BLOCK 04
 * Threshold Coverage and Budget Exhaustion
 */

registerTest(
    "ADI2-B08",
    "Threshold coverage budget integrity",
    () => {

        const engine = requireEngine();

        const result = engine.run(
            createParameters({
                count: 100,
                scale: 0.5,
                angle: 180,
                radiusStart: 0.1,
                radiusEnd: 1.0,
                radiusStep: 0.005
            })
        );

        const budget =
            verifyBudgetAccounting(result);

        const coverage =
            result.thresholdCoverage;

        assert.equal(
            budget.initialEvaluations,
            895950
        );

        assert.equal(
            coverage.thresholds.length,
            coverage.totalThresholdPairs
        );

        assert.equal(
            coverage.sampledThresholdPairs +
            coverage.betweenSampleThresholdPairs +
            coverage.beyondLastSampleThresholdPairs,
            coverage.totalThresholdPairs
        );

        for (const threshold of coverage.thresholds) {

            assertNear(
                threshold.radius,
                threshold.distance / 2
            );

            assert.ok(
                [
                    "SAMPLED",
                    "BETWEEN_SAMPLES",
                    "BEYOND_LAST_SAMPLE"
                ].includes(threshold.coverage)
            );
        }

        return {
            ...budget,

            totalThresholds:
                coverage.totalThresholdPairs,

            sampledThresholds:
                coverage.sampledThresholdPairs,

            betweenSampleThresholds:
                coverage.betweenSampleThresholdPairs,

            beyondLastSampleThresholds:
                coverage.beyondLastSampleThresholdPairs,

            coverageIntegrity: true
        };
    }
);


registerTest(
    "ADI2-B09",
    "Follow-up investigation limit enforcement",
    () => {

        const engine = requireEngine();

        const result = engine.run(
            createParameters({
                count: 50,
                radiusStart: 0.1,
                radiusEnd: 1.0,
                radiusStep: 0.01
            })
        );

        const followUp = result.followUp;

        assert.ok(
            followUp.queuedInvestigations > 32
        );

        assert.ok(
            followUp.attemptedInvestigations <= 32
        );

        assert.ok(
            followUp.deferredInvestigations > 0
        );

        assert.equal(
            followUp.completedInvestigations +
            followUp.deferredInvestigations,
            followUp.queuedInvestigations
        );

        assert.equal(
            followUp.queueExhausted,
            false
        );

        for (const item of followUp.deferred) {

            assert.ok(
                [
                    "FOLLOW_UP_LIMIT_REACHED",
                    "BUDGET_LIMIT_REACHED"
                ].includes(item.investigationStatus)
            );
        }

        return {
            ...verifyBudgetAccounting(result),

            queued:
                followUp.queuedInvestigations,

            attempted:
                followUp.attemptedInvestigations,

            completed:
                followUp.completedInvestigations,

            deferred:
                followUp.deferredInvestigations,

            maximumFollowUps: 32,

            queueIntegrity: true
        };
    }
);


registerTest(
    "ADI2-B10",
    "Budget-limited investigation recovery",
    () => {

        const engine = requireEngine();

        const result = engine.run(
            createParameters({
                count: 200,
                scale: 0.5,
                angle: 180,
                radiusStart: 0.1,
                radiusEnd: 0.59,
                radiusStep: 0.01
            })
        );

        const budget =
            verifyBudgetAccounting(result);

        const followUp = result.followUp;

        const status =
            result.intelligence.investigationStatus;

        assert.equal(
            budget.initialEvaluations,
            995000
        );

        assert.ok(
            followUp.deferredInvestigations > 0
        );

        assert.equal(
            status.investigationStatus,
            "FURTHER_INVESTIGATION_REQUIRED"
        );

        assert.ok(
            status.unresolvedCount > 0
        );

        assert.equal(
            followUp.completedInvestigations +
            followUp.deferredInvestigations,
            followUp.queuedInvestigations
        );

        assert.equal(
            result.independentVerification,
            false
        );

        return {
            ...budget,

            deferredInvestigations:
                followUp.deferredInvestigations,

            unresolvedInvestigations:
                status.unresolvedCount,

            investigationStatus:
                status.investigationStatus,

            incompleteWorkPreserved: true,

            budgetIntegrity: true
        };
    }
);

// END OF BLOCK 04
/*
 * BLOCK 05
 * Sampling and Geometric Edge Cases
 */

registerTest(
    "ADI2-B11",
    "Unaligned radius sweep endpoint",
    () => {

        const engine = requireEngine();

        const result = engine.run(
            createParameters({
                radiusStart: 0.1,
                radiusEnd: 0.255,
                radiusStep: 0.03
            })
        );

        const sweep = result.sweep;

        assert.equal(
            sweep.evaluatedConfigurations,
            6
        );

        assertNear(
            sweep.firstSampleRadius,
            0.1
        );

        assertNear(
            sweep.lastSampleRadius,
            0.25
        );

        for (const configuration of
            sweep.configurations) {

            assert.ok(
                configuration.radius <= 0.255
            );
        }

        return {
            ...verifyBudgetAccounting(result),

            requestedEndRadius: 0.255,

            actualLastSample:
                sweep.lastSampleRadius,

            configurations:
                sweep.evaluatedConfigurations,

            endpointOvershoot: false
        };
    }
);


registerTest(
    "ADI2-B12",
    "Investigation without transitions",
    () => {

        const engine = requireEngine();

        const result = engine.run(
            createParameters({
                count: 10,
                scale: 10,
                angle: 137.50776405003785,
                radiusStart: 0.01,
                radiusEnd: 0.05,
                radiusStep: 0.01
            })
        );

        assert.equal(
            result.sweep.totalTransitions,
            0
        );

        assert.equal(
            result.thresholdCoverage.totalThresholdPairs,
            0
        );

        assert.equal(
            result.followUp.queuedInvestigations,
            0
        );

        assert.equal(
            result.followUp.queueExhausted,
            true
        );

        assert.equal(
            result.intelligence.sensitivity.highestSensitivity,
            null
        );

        assert.equal(
            result.intelligence.anomalies.length,
            0
        );

        return {
            ...verifyBudgetAccounting(result),

            transitions: 0,

            thresholds: 0,

            queuedInvestigations: 0,

            anomalies: 0,

            emptyInvestigationHandled: true
        };
    }
);


registerTest(
    "ADI2-B13",
    "Single configuration investigation",
    () => {

        const engine = requireEngine();

        const result = engine.run(
            createParameters({
                radiusStart: 0.25,
                radiusEnd: 0.25,
                radiusStep: 0.01
            })
        );

        assert.equal(
            result.sweep.evaluatedConfigurations,
            1
        );

        assert.equal(
            result.sweep.totalTransitions,
            0
        );

        const counts =
            result.sweep.configurations[0]
                .relationshipCounts;

        assert.equal(counts.Intersection, 10);

        assert.equal(
            counts["External Tangency"],
            1
        );

        assert.equal(counts.Separation, 34);

        assert.equal(
            result.thresholdCoverage.sampledThresholdPairs,
            1
        );

        return {
            ...verifyBudgetAccounting(result),

            configurations: 1,

            radius: 0.25,

            relationshipCounts: counts,

            transitions: 0,

            singleConfigurationHandled: true
        };
    }
);


registerTest(
    "ADI2-B14",
    "Threshold beyond final sampled radius",
    () => {

        const engine = requireEngine();

        const result = engine.run(
            createParameters({
                count: 2,
                scale: 0.5,
                radiusStart: 0.1,
                radiusEnd: 0.26,
                radiusStep: 0.1
            })
        );

        assertNear(
            result.sweep.lastSampleRadius,
            0.2
        );

        const coverage =
            result.thresholdCoverage;

        assert.equal(
            coverage.totalThresholdPairs,
            1
        );

        assert.equal(
            coverage.sampledThresholdPairs,
            0
        );

        assert.equal(
            coverage.beyondLastSampleThresholdPairs,
            1
        );

        assertNear(
            coverage.thresholds[0].radius,
            0.25
        );

        assert.equal(
            coverage.thresholds[0].coverage,
            "BEYOND_LAST_SAMPLE"
        );

        return {
            ...verifyBudgetAccounting(result),

            requestedEndRadius: 0.26,

            actualLastSample: 0.2,

            analyticalThreshold: 0.25,

            coverage: "BEYOND_LAST_SAMPLE",

            unsampledThresholdPreserved: true
        };
    }
);
registerTest(
    "ADI2-B15",
    "Extreme computational boundary execution",
    () => {

        const engine = requireEngine();

        const result = engine.run(
            createParameters({
                count: 78,
                scale: 10,
                angle: 137.50776405003785,
                radiusStart: 0.01,
                radiusEnd: 0.0432,
                radiusStep: 0.0001
            })
        );

        const budget =
            verifyBudgetAccounting(result);

        assert.equal(result.objects.length, 78);

        assert.equal(result.pairs.length, 3003);

        assert.equal(
            result.sweep.evaluatedConfigurations,
            333
        );

        assert.equal(
            budget.initialEvaluations,
            999999
        );

        assert.equal(
            budget.totalEvaluations,
            999999
        );

        assert.equal(
            budget.remainingBudget,
            1
        );

        assert.equal(
            result.thresholdCoverage.totalThresholdPairs,
            0
        );

        assert.equal(
            result.sweep.totalTransitions,
            0
        );

        for (const configuration of
            result.sweep.configurations) {

            assert.equal(
                configuration.relationshipCounts.Separation,
                3003
            );

            assert.equal(
                Object.values(
                    configuration.relationshipCounts
                ).reduce((a, b) => a + b, 0),
                3003
            );
        }

        return {
            ...budget,

            objects: 78,

            uniquePairs: 3003,

            configurations: 333,

            budgetUtilizationPercent:
                budget.totalEvaluations /
                budget.maximumBudget * 100,

            extremeBoundaryVerified: true
        };
    }
);


registerTest(
    "ADI2-B16",
    "Extreme budget-driven investigation deferral",
    () => {

        const engine = requireEngine();

        const result = engine.run(
            createParameters({
                count: 78,
                scale: 0.5,
                angle: 180,
                radiusStart: 0.1,
                radiusEnd: 0.432,
                radiusStep: 0.001
            })
        );

        const budget =
            verifyBudgetAccounting(result);

        const coverage =
            result.thresholdCoverage;

        const followUp =
            result.followUp;

        const status =
            result.intelligence.investigationStatus;

        assert.equal(result.pairs.length, 3003);

        assert.equal(
            result.sweep.evaluatedConfigurations,
            333
        );

        assert.equal(
            budget.initialEvaluations,
            999999
        );

        assert.equal(
            budget.totalEvaluations,
            999999
        );

        assert.equal(
            budget.remainingBudget,
            1
        );

        assert.ok(
            coverage.totalThresholdPairs > 0
        );

        assert.equal(
            coverage.thresholds.length,
            coverage.totalThresholdPairs
        );

        assert.equal(
            coverage.sampledThresholdPairs +
            coverage.betweenSampleThresholdPairs +
            coverage.beyondLastSampleThresholdPairs,
            coverage.totalThresholdPairs
        );

        assert.ok(
            followUp.queuedInvestigations > 0
        );

        assert.equal(
            followUp.attemptedInvestigations,
            0
        );

        assert.equal(
            followUp.completedInvestigations,
            0
        );

        assert.equal(
            followUp.deferredInvestigations,
            followUp.queuedInvestigations
        );

        assert.equal(
            followUp.deferred.length,
            followUp.queuedInvestigations
        );

        for (const item of followUp.deferred) {

            assert.equal(
                item.investigationStatus,
                "BUDGET_LIMIT_REACHED"
            );
        }

        assert.equal(
            followUp.queueExhausted,
            false
        );

        assert.equal(
            status.investigationStatus,
            "FURTHER_INVESTIGATION_REQUIRED"
        );

        assert.equal(
            status.unresolvedCount,
            followUp.queuedInvestigations
        );

        assert.equal(
            result.independentVerification,
            false
        );

        return {
            ...budget,

            analyticalThresholds:
                coverage.totalThresholdPairs,

            queuedInvestigations:
                followUp.queuedInvestigations,

            attemptedInvestigations:
                followUp.attemptedInvestigations,

            deferredInvestigations:
                followUp.deferredInvestigations,

            unresolvedInvestigations:
                status.unresolvedCount,

            deferralReason:
                "BUDGET_LIMIT_REACHED",

            investigationStatus:
                status.investigationStatus,

            incompleteWorkPreserved: true,

            extremeBoundaryVerified: true
        };
    }
);

// END OF BLOCK 05
/*
 * BLOCK 06
 * Automated Execution and Boundary Reporting
 */

function executeBoundaryTests() {

    results.length = 0;

    assert.equal(
        tests.length,
        16,
        "Incomplete boundary test registry."
    );

    for (const test of tests) {

        const started = performance.now();

        let evidence = null;
        let error = null;
        let status = "PASS";

        try {

            evidence = test.execute();

        } catch (failure) {

            status = "FAIL";

            error = {
                name: failure.name,
                message: failure.message,
                stack: failure.stack || null
            };
        }

        const durationMs =
            performance.now() - started;

        results.push({
            id: test.id,
            name: test.name,
            status,
            durationMs,
            evidence,
            error
        });

        console.log(
            `${status} | ${test.id} | ${test.name}`
        );

        if (error) {

            console.log(
                `ERROR: ${error.message}`
            );
        }
    }

    return results;
}


function createBoundaryReport() {

    const passed = results.filter(
        item => item.status === "PASS"
    ).length;

    const failed = results.filter(
        item => item.status === "FAIL"
    ).length;

    return {
        platform: "CipherGrid",

        module: MODULE,

        laboratoryVersion: VERSION,

        engineVersion: ENGINE.VERSION,

        reportTimestamp:
            new Date().toISOString(),

        executionEnvironment: {
            engine: "NODE_JS",
            nodeVersion: process.version,
            platform: process.platform,
            architecture: process.arch
        },

        computationalLimits:
            EXPECTED_LIMITS,

        verificationSummary: {
            totalTests: results.length,
            passed,
            failed,

            status:
                failed === 0
                ? "PASS"
                : "FAIL"
        },

        verificationResults: results,

        verificationScope:
            "COMPUTATIONAL_BOUNDARY_TESTING",

       nearMaximumBudgetTested: results.some(
    item =>
        item.id === "ADI2-B05" &&
        item.status === "PASS"
),

        extremeBoundaryTested: results.some(
    item =>
        item.id === "ADI2-B15" &&
        item.status === "PASS"
),

budgetDrivenDeferralVerified: results.some(
    item =>
        item.id === "ADI2-B16" &&
        item.status === "PASS"
),

exactMaximumBudgetTested: false,

        independentMathematicalVerification: false,

        persistentStorageTested: false,

        formalProof: false,

        physicalValidation: false,

        noveltyEstablished: false,

        verificationBoundaries: [
            "Tests execute the existing JavaScript engine.",
            "Near-limit workload targets 995000 evaluations.",
"Extreme workload targets 999999 evaluations.",
"Budget-driven deferral is tested with one evaluation remaining.",
            "Exact budget exhaustion remains untested.",
            "Failed tests require investigation.",
            "Node.js performance differs from mobile browsers.",
            "No independent mathematical proof is established."
        ]
    };
}


function main() {

    console.log("=".repeat(60));

    console.log(
        "CIPHERGRID COMPUTATIONAL BOUNDARY VERIFICATION"
    );

    console.log(`Module: ${MODULE}`);
    console.log(`Version: ${VERSION}`);
    console.log(`Node.js: ${process.version}`);

    console.log("=".repeat(60));

    const started = performance.now();

    executeBoundaryTests();

    const report = createBoundaryReport();

    report.executionTimeMs =
        performance.now() - started;

    const filename =
        "ciphergrid-adi-boundary-report-v02.json";

    fs.writeFileSync(
        filename,
        JSON.stringify(report, null, 2) + "\n",
        "utf8"
    );

    const summary =
        report.verificationSummary;

    console.log("-".repeat(60));

    console.log(
        `Total tests: ${summary.totalTests}`
    );

    console.log(
        `Passed: ${summary.passed}`
    );

    console.log(
        `Failed: ${summary.failed}`
    );

    console.log(
        `Verification status: ${summary.status}`
    );

    console.log(
        `Execution time: ${report.executionTimeMs.toFixed(3)} ms`
    );

    console.log(
        `Report saved: ${filename}`
    );

    console.log("=".repeat(60));

    process.exitCode =
        summary.failed === 0 ? 0 : 1;
}


main();

// END OF BLOCK 06
// END OF CG-ADI BOUNDARY VERIFICATION V0.2.0


