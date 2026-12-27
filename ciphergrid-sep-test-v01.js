"use strict";

// ============================================================
// CIPHERGRID SCIENTIFIC EVIDENCE PRESERVATION
// Independent Verification Laboratory
// Module: CG-SEP-TEST-01
// Version: 0.1.0
// BLOCK 01
// Verification Foundation and Test Isolation
// ============================================================

const fs = require("node:fs");
const path = require("node:path");
const os = require("node:os");
const crypto = require("node:crypto");
const assert = require("node:assert/strict");

const VERSION = "0.1.0";
const MODULE = "CG-SEP-TEST-01";

const ENGINE_FILE = path.join(
    __dirname,
    "ciphergrid-sep-v01.js"
);

const TEST_RESULTS = [];

function utcTimestamp() {

    return new Date().toISOString();

}

function createTestEnvironment() {

    assert.ok(
        fs.existsSync(ENGINE_FILE),
        "Preservation engine not found."
    );

    const testRoot = fs.mkdtempSync(
        path.join(
            os.tmpdir(),
            "ciphergrid-sep-test-"
        )
    );

    try {

        const isolatedEngine = path.join(
            testRoot,
            "ciphergrid-sep-v01.js"
        );

        fs.copyFileSync(
            ENGINE_FILE,
            isolatedEngine,
            fs.constants.COPYFILE_EXCL
        );

        const engine = require(isolatedEngine);

        return {

            root: testRoot,

            engine: engine,

            archiveRoot: path.join(
                testRoot,
                "scientific-evidence"
            ),

            syntheticEvidenceOnly: true

        };

    } catch (error) {

        fs.rmSync(testRoot, {
            recursive: true,
            force: true
        });

        throw error;

    }

}

// ============================================================
// END BLOCK 01
// ============================================================
// ============================================================
// BLOCK 02
// Synthetic Evidence and Verification Utilities
// ============================================================

function calculateSHA256(content) {

    return crypto
        .createHash("sha256")
        .update(content)
        .digest("hex");

}


function createSyntheticEvidence(environment) {

    const filename = path.join(

        environment.root,

        `synthetic-${crypto.randomUUID()}.json`

    );

    const evidence = {

        platform: "CipherGrid",

        evidenceOrigin: "SYNTHETIC_TEST",

        synthetic: true,

        scientificValidity: false,

        values: [1, 2, 3, 4, 5],

        generatedAt: utcTimestamp()

    };

    const content =
        JSON.stringify(evidence, null, 2) + "\n";

    fs.writeFileSync(filename, content, {

        encoding: "utf8",

        flag: "wx",

        mode: 0o600

    });

    return {

        filename: filename,

        content: content,

        sha256: calculateSHA256(content),

        bytes: Buffer.byteLength(content)

    };

}


function createSyntheticMetadata(overrides = {}) {

    return {

        sourceModule: "CG-SEP-SYNTHETIC",

        sourceVersion: VERSION,

        protocol: "CG-SVP-01",

        evidenceType: "COMPUTATIONAL_EXECUTION",

        verificationStatus: "UNVERIFIED",

        verificationScope:
            "Synthetic preservation testing only.",

        scientificLimitations: [

            "Synthetic evidence only.",

            "No scientific discovery established.",

            "No physical validation performed."

        ],

        provenance: {

            engine: "SYNTHETIC_TEST",

            engineVersion: VERSION,

            runtime: process.version,

            gitCommit: "0".repeat(40),

            engineSHA256: calculateSHA256(
                fs.readFileSync(ENGINE_FILE)
            ),

            generatedAt: utcTimestamp(),

            synthetic: true

        },

        ...overrides

    };

}


function destroyTestEnvironment(environment) {

    const root = path.resolve(environment.root);

    assert.equal(

        path.dirname(root),

        path.resolve(os.tmpdir()),

        "Unsafe test cleanup location."

    );

    assert.ok(

        path.basename(root)
            .startsWith("ciphergrid-sep-test-"),

        "Unsafe test directory identifier."

    );

    assert.equal(

        environment.syntheticEvidenceOnly,

        true,

        "Cleanup restricted to synthetic environments."

    );

    const information = fs.lstatSync(root);

    assert.ok(

        information.isDirectory() &&
        !information.isSymbolicLink(),

        "Unsafe test cleanup directory."

    );

    fs.rmSync(root, {

        recursive: true,

        force: true

    });

}


function recordTest(testId, name, operation) {

    const startedAt = utcTimestamp();

    const started = process.hrtime.bigint();

    let environment;

    const result = {

        testId: testId,

        name: name,

        startedAt: startedAt,

        status: "FAIL"

    };

    try {

        environment = createTestEnvironment();

        result.evidence = operation(environment);

        result.status = "PASS";

    } catch (error) {

        result.error = error.message;

    } finally {

        if (environment) {

            try {

                destroyTestEnvironment(environment);

            } catch (error) {

                result.status = "FAIL";

                result.cleanupError = error.message;

            }

        }

        result.executionMs = Number(

            process.hrtime.bigint() - started

        ) / 1e6;

        result.completedAt = utcTimestamp();

        TEST_RESULTS.push(result);

        console.log(

            `[${result.status}] ${testId} - ${name}`

        );

    }

    return result;

}

// ============================================================
// END BLOCK 02
// ============================================================
