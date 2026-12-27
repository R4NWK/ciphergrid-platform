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
// ============================================================
// BLOCK 03
// Core Evidence Preservation Tests
// ============================================================

function testEngineInitialization(environment) {

    const info = environment.engine.getEngineInfo();

    assert.equal(info.version, "0.1.0");

    assert.equal(info.module, "CG-SEP-01");

    assert.equal(
        info.architecture,
        "LOCAL_FILESYSTEM_ARCHIVE"
    );

    assert.equal(
        info.security.automaticPublicDisclosure,
        false
    );

    assert.equal(
        info.security.automaticScientificPromotion,
        false
    );

    assert.equal(
        info.independentlyVerified,
        false
    );

    return {

        engineVersion: info.version,

        architecture: info.architecture,

        supportedOperations:
            info.supportedOperations.length,

        initializationVerified: true

    };

}


function testEvidenceRegistration(environment) {

    const source = createSyntheticEvidence(environment);

    const result = environment.engine.registerEvidence(

        source.filename,

        createSyntheticMetadata()

    );

    assert.equal(result.status, "REGISTERED");

    assert.equal(result.registered, true);

    assert.equal(result.integrityVerified, true);

    assert.equal(result.audit.auditStatus, "PASS");

    assert.equal(
        result.registryRecord.evidenceSHA256,
        source.sha256
    );

    assert.equal(
        result.registryRecord.originalSizeBytes,
        source.bytes
    );

    return {

        evidenceId: result.evidenceId,

        registrationStatus: result.status,

        sha256: source.sha256,

        bytes: source.bytes

    };

}


function testOriginalEvidencePreservation(environment) {

    const source = createSyntheticEvidence(environment);

    const result = environment.engine.registerEvidence(

        source.filename,

        createSyntheticMetadata()

    );

    const archivedFilename = path.join(

        environment.archiveRoot,

        result.evidenceId,

        "original-evidence"

    );

    const original = fs.readFileSync(source.filename);

    const archived = fs.readFileSync(archivedFilename);

    assert.deepEqual(original, archived);

    assert.equal(

        calculateSHA256(archived),

        source.sha256

    );

    assert.equal(

        result.manifest.preservation
            .originalEvidencePreserved,

        true

    );

    return {

        originalPreserved: true,

        byteForByteMatch: true,

        sha256Match: true,

        preservedBytes: archived.length

    };

}


function testEvidenceRetrieval(environment) {

    const source = createSyntheticEvidence(environment);

    const registered = environment.engine.registerEvidence(

        source.filename,

        createSyntheticMetadata()

    );

    const retrieved = environment.engine.retrieveEvidence(

        registered.evidenceId

    );

    assert.equal(

        retrieved.retrievalStatus,

        "INTEGRITY_VERIFIED"

    );

    assert.deepEqual(

        retrieved.evidence,

        Buffer.from(source.content, "utf8")

    );

    assert.equal(

        calculateSHA256(retrieved.evidence),

        source.sha256

    );

    return {

        retrievalStatus: retrieved.retrievalStatus,

        contentVerified: true,

        fingerprintVerified: true

    };

}


function testDuplicatePrevention(environment) {

    const source = createSyntheticEvidence(environment);

    const metadata = createSyntheticMetadata();

    const first = environment.engine.registerEvidence(

        source.filename,

        metadata

    );

    const second = environment.engine.registerEvidence(

        source.filename,

        metadata

    );

    assert.equal(first.registered, true);

    assert.equal(second.registered, false);

    assert.equal(second.status, "DUPLICATE_DETECTED");

    assert.equal(second.existingRecords.length, 1);

    assert.equal(

        second.existingRecords[0].evidenceId,

        first.evidenceId

    );

    const summary =
        environment.engine.getRegistrySummary();

    assert.equal(summary.totalRegisteredEvidence, 1);

    return {

        duplicatePrevented: true,

        totalRegisteredEvidence:
            summary.totalRegisteredEvidence,

        originalEvidenceId: first.evidenceId

    };

}


function testScientificStatusPreservation(environment) {

    const source = createSyntheticEvidence(environment);

    const result = environment.engine.registerEvidence(

        source.filename,

        createSyntheticMetadata()

    );

    const verification =
        result.manifest.scientificVerification;

    assert.equal(verification.status, "UNVERIFIED");

    assert.equal(
        verification.statusOrigin,
        "SOURCE_DECLARED"
    );

    assert.equal(
        verification.automaticPromotion,
        false
    );

    assert.equal(
        verification.independentlyValidatedBySEP,
        false
    );

    assert.equal(

        result.manifest.confidentiality.classification,

        "PRIVATE"

    );

    assert.equal(

        result.manifest.confidentiality
            .publicDisclosureAuthorized,

        false

    );

    return {

        scientificStatus: verification.status,

        automaticPromotion: false,

        confidentialityClassification: "PRIVATE",

        publicDisclosureAuthorized: false

    };

}

// ============================================================
// END BLOCK 03
// ============================================================
// ============================================================
// BLOCK 04
// Integrity and Invalid Input Tests
// ============================================================

function testInvalidMetadataRejection(environment) {

    const source = createSyntheticEvidence(environment);

    const invalidCases = [

        { sourceModule: "" },

        { sourceVersion: "" },

        { protocol: "INVALID_PROTOCOL" },

        { evidenceType: "INVALID_TYPE" },

        { verificationStatus: "INVALID_STATUS" },

        { verificationScope: "" },

        { scientificLimitations: [] },

        { provenance: null }

    ];

    for (const overrides of invalidCases) {

        assert.throws(() => {

            environment.engine.registerEvidence(

                source.filename,

                createSyntheticMetadata(overrides)

            );

        });

    }

    const summary =
        environment.engine.getRegistrySummary();

    assert.equal(summary.totalRegisteredEvidence, 0);

    return {

        invalidCasesTested: invalidCases.length,

        rejectedCases: invalidCases.length,

        unauthorizedRegistrations: 0

    };

}


function testInvalidProvenanceRejection(environment) {

    const source = createSyntheticEvidence(environment);

    const invalidCases = [

        { engine: "" },

        { engineVersion: "" },

        { runtime: "" },

        { gitCommit: "invalid-commit" },

        { engineSHA256: "invalid-hash" },

        { generatedAt: "invalid-timestamp" }

    ];

    for (const overrides of invalidCases) {

        const metadata = createSyntheticMetadata();

        metadata.provenance = {

            ...metadata.provenance,

            ...overrides

        };

        assert.throws(() => {

            environment.engine.registerEvidence(

                source.filename,

                metadata

            );

        });

    }

    assert.equal(

        environment.engine.getRegistrySummary()
            .totalRegisteredEvidence,

        0

    );

    return {

        invalidProvenanceCases: invalidCases.length,

        rejectedCases: invalidCases.length

    };

}


function testInvalidEvidenceSource(environment) {

    const missingFilename = path.join(

        environment.root,

        "missing-evidence.json"

    );

    const emptyFilename = path.join(

        environment.root,

        "empty-evidence.json"

    );

    fs.writeFileSync(emptyFilename, "", {

        flag: "wx"

    });

    const invalidSources = [

        missingFilename,

        emptyFilename,

        environment.root

    ];

    for (const filename of invalidSources) {

        assert.throws(() => {

            environment.engine.registerEvidence(

                filename,

                createSyntheticMetadata()

            );

        });

    }

    assert.equal(

        environment.engine.getRegistrySummary()
            .totalRegisteredEvidence,

        0

    );

    return {

        missingFileRejected: true,

        emptyFileRejected: true,

        directoryRejected: true

    };

}


function testCorruptedEvidenceDetection(environment) {

    const source = createSyntheticEvidence(environment);

    const registered = environment.engine.registerEvidence(

        source.filename,

        createSyntheticMetadata()

    );

    const filename = path.join(

        environment.archiveRoot,

        registered.evidenceId,

        "original-evidence"

    );

    const corrupted = fs.readFileSync(filename);

    corrupted[0] ^= 1;

    fs.writeFileSync(filename, corrupted);

    assert.equal(corrupted.length, source.bytes);

    assert.throws(() => {

        environment.engine.verifyEvidence(

            registered.evidenceId

        );

    }, /integrity failure/i);

    assert.throws(() => {

        environment.engine.retrieveEvidence(

            registered.evidenceId

        );

    }, /integrity failure/i);

    const audit = environment.engine.auditArchive();

    assert.equal(audit.overallStatus, "FAIL");

    assert.equal(audit.failed, 1);

    return {

        sameSizeCorruptionDetected: true,

        verificationBlocked: true,

        retrievalBlocked: true,

        archiveAuditStatus: audit.overallStatus

    };

}


function testManifestTamperDetection(environment) {

    const source = createSyntheticEvidence(environment);

    const registered = environment.engine.registerEvidence(

        source.filename,

        createSyntheticMetadata()

    );

    const filename = path.join(

        environment.archiveRoot,

        registered.evidenceId,

        "manifest.json"

    );

    const manifest = JSON.parse(

        fs.readFileSync(filename, "utf8")

    );

    manifest.scientificVerification.status =
        "FORMALLY_VERIFIED";

    fs.writeFileSync(

        filename,

        JSON.stringify(manifest, null, 2) + "\n"

    );

    assert.throws(() => {

        environment.engine.verifyEvidence(

            registered.evidenceId

        );

    }, /manifest integrity failure/i);

    const audit = environment.engine.auditArchive();

    assert.equal(audit.overallStatus, "FAIL");

    assert.equal(audit.failed, 1);

    return {

        manifestTamperingDetected: true,

        unauthorizedPromotionDetected: true,

        archiveAuditStatus: audit.overallStatus

    };

}


function testRegistryTamperDetection(environment) {

    const source = createSyntheticEvidence(environment);

    const registered = environment.engine.registerEvidence(

        source.filename,

        createSyntheticMetadata()

    );

    const filename = path.join(

        environment.archiveRoot,

        "registry",

        `${registered.evidenceId}.json`

    );

    const record = JSON.parse(

        fs.readFileSync(filename, "utf8")

    );

    record.verificationStatus = "FORMALLY_VERIFIED";

    fs.writeFileSync(

        filename,

        JSON.stringify(record, null, 2) + "\n"

    );

    assert.throws(() => {

        environment.engine.verifyEvidence(

            registered.evidenceId

        );

    }, /registry and manifest metadata mismatch/i);

    const audit = environment.engine.auditArchive();

    assert.equal(audit.overallStatus, "FAIL");

    assert.equal(audit.failed, 1);

    return {

        registryTamperingDetected: true,

        metadataMismatchDetected: true,

        archiveAuditStatus: audit.overallStatus

    };

}

// ============================================================
// END BLOCK 04
// ============================================================
// ============================================================
// BLOCK 05
// Transaction Protection and Archive Recovery Tests
// ============================================================

function testRegistrationLockProtection(environment) {

    const source = createSyntheticEvidence(environment);

    const lockDirectory = path.join(

        environment.archiveRoot,

        ".registration-lock"

    );

    fs.mkdirSync(lockDirectory, {

        recursive: true,

        mode: 0o700

    });

    const lock = environment.engine.inspectRegistrationLock();

    assert.equal(lock.locked, true);

    assert.equal(lock.status, "INCOMPLETE_LOCK");

    assert.throws(() => {

        environment.engine.registerEvidence(

            source.filename,

            createSyntheticMetadata()

        );

    }, /archive lock exists/i);

    const recovery =
        environment.engine.inspectRecovery();

    assert.equal(

        recovery.recoveryStatus,

        "BLOCKED_BY_LOCK"

    );

    assert.ok(fs.existsSync(lockDirectory));

    return {

        registrationBlocked: true,

        recoveryInspectionBlocked: true,

        existingLockPreserved: true

    };

}


function testExistingRecordProtection(environment) {

    const source = createSyntheticEvidence(environment);

    const metadata = createSyntheticMetadata();

    const registered = environment.engine.registerEvidence(

        source.filename,

        metadata

    );

    const filename = path.join(

        environment.archiveRoot,

        "registry",

        `${registered.evidenceId}.json`

    );

    const originalRecord = fs.readFileSync(filename);

    const originalHash = calculateSHA256(originalRecord);

    const duplicate = environment.engine.registerEvidence(

        source.filename,

        metadata

    );

    assert.equal(

        duplicate.status,

        "DUPLICATE_DETECTED"

    );

    const currentRecord = fs.readFileSync(filename);

    assert.deepEqual(originalRecord, currentRecord);

    assert.equal(

        calculateSHA256(currentRecord),

        originalHash

    );

    assert.equal(

        environment.engine.getRegistrySummary()
            .totalRegisteredEvidence,

        1

    );

    return {

        existingRecordPreserved: true,

        recordFingerprintUnchanged: true,

        duplicateRegistrationPrevented: true

    };

}


function testOrphanedArchiveDetection(environment) {

    const source = createSyntheticEvidence(environment);

    const registered = environment.engine.registerEvidence(

        source.filename,

        createSyntheticMetadata()

    );

    const registryFilename = path.join(

        environment.archiveRoot,

        "registry",

        `${registered.evidenceId}.json`

    );

    fs.unlinkSync(registryFilename);

    const recovery =
        environment.engine.inspectRecovery();

    assert.equal(

        recovery.recoveryStatus,

        "REVIEW_REQUIRED"

    );

    assert.ok(

        recovery.orphanedArchives.includes(

            registered.evidenceId

        )

    );

    assert.equal(recovery.automaticRecovery, false);

    assert.equal(recovery.evidenceDeleted, false);

    assert.ok(

        fs.existsSync(

            path.join(

                environment.archiveRoot,

                registered.evidenceId,

                "original-evidence"

            )

        )

    );

    return {

        orphanDetected: true,

        automaticRecovery: false,

        originalEvidenceRetained: true

    };

}


function testOrphanedEvidenceRecovery(environment) {

    const source = createSyntheticEvidence(environment);

    const registered = environment.engine.registerEvidence(

        source.filename,

        createSyntheticMetadata()

    );

    const registryFilename = path.join(

        environment.archiveRoot,

        "registry",

        `${registered.evidenceId}.json`

    );

    fs.unlinkSync(registryFilename);

    const recovered = environment.engine.recoverEvidence(

        registered.evidenceId

    );

    assert.equal(

        recovered.recoveryStatus,

        "RECOVERED"

    );

    assert.equal(recovered.integrityVerified, true);

    assert.equal(

        recovered.authenticityIndependentlyEstablished,

        false

    );

    assert.equal(

        recovered.audit.auditStatus,

        "PASS"

    );

    assert.equal(

        recovered.registryRecord.evidenceSHA256,

        source.sha256

    );

    const audit = environment.engine.auditArchive();

    assert.equal(audit.overallStatus, "PASS");

    assert.equal(audit.totalRegisteredEvidence, 1);

    return {

        recoveryStatus: recovered.recoveryStatus,

        originalIdentifierPreserved: true,

        evidenceIntegrityVerified: true,

        archiveAuditStatus: audit.overallStatus

    };

}


function testDuplicateRecoveryRejection(environment) {

    const source = createSyntheticEvidence(environment);

    const metadata = createSyntheticMetadata();

    const registered = environment.engine.registerEvidence(

        source.filename,

        metadata

    );

    const originalDirectory = path.join(

        environment.archiveRoot,

        registered.evidenceId

    );

    const duplicateId =
        `CG-SEP-${crypto.randomUUID()}`;

    const duplicateDirectory = path.join(

        environment.archiveRoot,

        duplicateId

    );

    fs.cpSync(

        originalDirectory,

        duplicateDirectory,

        {

            recursive: true,

            force: false,

            errorOnExist: true

        }

    );

    const manifestFilename = path.join(

        duplicateDirectory,

        "manifest.json"

    );

    const manifest = JSON.parse(

        fs.readFileSync(manifestFilename, "utf8")

    );

    manifest.evidenceId = duplicateId;

    manifest.preservation.archivePath =
        `${duplicateId}/original-evidence`;

    fs.writeFileSync(

        manifestFilename,

        JSON.stringify(manifest, null, 2) + "\n"

    );

    assert.throws(() => {

        environment.engine.recoverEvidence(duplicateId);

    }, /duplicate evidence already registered/i);

    assert.equal(

        environment.engine.getRegistrySummary()
            .totalRegisteredEvidence,

        1

    );

    assert.ok(fs.existsSync(duplicateDirectory));

    return {

        duplicateRecoveryBlocked: true,

        originalRegistrationPreserved: true,

        orphanRetainedForManualReview: true

    };

}


function testCleanRecoveryInspection(environment) {

    const source = createSyntheticEvidence(environment);

    environment.engine.registerEvidence(

        source.filename,

        createSyntheticMetadata()

    );

    const recovery =
        environment.engine.inspectRecovery();

    assert.equal(

        recovery.recoveryStatus,

        "NO_RECOVERY_REQUIRED"

    );

    assert.equal(recovery.orphanedArchives.length, 0);

    assert.equal(recovery.unexpectedEntries.length, 0);

    assert.equal(recovery.failedAudits.length, 0);

    const lock =
        environment.engine.inspectRegistrationLock();

    assert.equal(lock.locked, false);

    return {

        recoveryInspectionPassed: true,

        falseLockWarningPrevented: true,

        inspectionLockReleased: true

    };

}

// ============================================================
// END BLOCK 05
// ============================================================
// ============================================================
// BLOCK 06
// Filesystem Protection and Security Boundary Tests
// ============================================================

function testSymbolicLinkRejection(environment) {

    const source = createSyntheticEvidence(environment);

    const linkFilename = path.join(

        environment.root,

        "linked-evidence.json"

    );

    fs.symlinkSync(

        source.filename,

        linkFilename,

        "file"

    );

    assert.throws(() => {

        environment.engine.registerEvidence(

            linkFilename,

            createSyntheticMetadata()

        );

    }, /regular file/i);

    assert.equal(

        environment.engine.getRegistrySummary()
            .totalRegisteredEvidence,

        0

    );

    return {

        symbolicLinkRejected: true,

        unauthorizedRegistrations: 0

    };

}


function testInvalidIdentifierRejection(environment) {

    const invalidIdentifiers = [

        "../outside-archive",

        "../../registry",

        "/absolute-path",

        "invalid-evidence-id",

        ""

    ];

    for (const identifier of invalidIdentifiers) {

        assert.throws(() => {

            environment.engine.retrieveEvidence(

                identifier

            );

        }, /invalid scientific evidence identifier/i);

        assert.throws(() => {

            environment.engine.recoverEvidence(

                identifier

            );

        }, /invalid scientific evidence identifier/i);

    }

    return {

        invalidIdentifiersTested:
            invalidIdentifiers.length,

        unsafeRetrievalRejected: true,

        unsafeRecoveryRejected: true

    };

}


function testMalformedRegistryRejection(environment) {

    const source = createSyntheticEvidence(environment);

    const registered = environment.engine.registerEvidence(

        source.filename,

        createSyntheticMetadata()

    );

    const filename = path.join(

        environment.archiveRoot,

        "registry",

        `${registered.evidenceId}.json`

    );

    const original = fs.readFileSync(filename, "utf8");

    const invalidCases = [

        { sourceModule: "" },

        { sourceVersion: "" },

        { protocol: "INVALID_PROTOCOL" },

        { evidenceType: "INVALID_TYPE" },

        { originalSizeBytes: -1 },

        { originalFilename: "../unsafe.json" },

        { gitCommit: "invalid-commit" },

        { statusOrigin: "UNAUTHORIZED" },

        { publicDisclosureAuthorized: true },

        { registeredAt: "invalid-timestamp" }

    ];

    for (const overrides of invalidCases) {

        const record = {

            ...JSON.parse(original),

            ...overrides

        };

        fs.writeFileSync(

            filename,

            JSON.stringify(record, null, 2) + "\n"

        );

        assert.throws(() => {

            environment.engine.listEvidence();

        });

    }

    fs.writeFileSync(filename, original);

    const audit = environment.engine.auditArchive();

    assert.equal(audit.overallStatus, "PASS");

    return {

        invalidRegistryCases:
            invalidCases.length,

        rejectedCases:
            invalidCases.length,

        originalRegistryRestored: true,

        restoredArchiveStatus:
            audit.overallStatus

    };

}


function testMissingArchivedEvidence(environment) {

    const source = createSyntheticEvidence(environment);

    const registered = environment.engine.registerEvidence(

        source.filename,

        createSyntheticMetadata()

    );

    const filename = path.join(

        environment.archiveRoot,

        registered.evidenceId,

        "original-evidence"

    );

    fs.unlinkSync(filename);

    assert.throws(() => {

        environment.engine.retrieveEvidence(

            registered.evidenceId

        );

    }, /evidence source file not found/i);

    const audit = environment.engine.auditArchive();

    assert.equal(audit.overallStatus, "FAIL");

    assert.equal(audit.failed, 1);

    return {

        missingEvidenceDetected: true,

        retrievalBlocked: true,

        archiveAuditStatus: audit.overallStatus

    };

}


function testUnexpectedArchiveEntryDetection(environment) {

    const source = createSyntheticEvidence(environment);

    environment.engine.registerEvidence(

        source.filename,

        createSyntheticMetadata()

    );

    const filename = path.join(

        environment.archiveRoot,

        "unexpected-entry.txt"

    );

    fs.writeFileSync(

        filename,

        "Synthetic unexpected archive entry.",

        { flag: "wx" }

    );

    const audit = environment.engine.auditArchive();

    assert.equal(audit.overallStatus, "FAIL");

    assert.ok(

        audit.unexpectedEntries.includes(

            "unexpected-entry.txt"

        )

    );

    const recovery =
        environment.engine.inspectRecovery();

    assert.equal(

        recovery.recoveryStatus,

        "REVIEW_REQUIRED"

    );

    assert.ok(fs.existsSync(filename));

    return {

        unexpectedEntryDetected: true,

        manualReviewRequired: true,

        unexpectedEntryPreserved: true

    };

}


function testSecurityBoundaryDeclarations(environment) {

    const info = environment.engine.getEngineInfo();

    const security = info.security;

    assert.equal(

        security.automaticScientificPromotion,

        false

    );

    assert.equal(

        security.automaticPublicDisclosure,

        false

    );

    assert.equal(

        security.independentAuthenticityVerification,

        false

    );

    assert.equal(

        security.subscriberAccessControl,

        false

    );

    assert.equal(

        security.immutableStorage,

        false

    );

    assert.equal(

        security.permanentStorageGuaranteed,

        false

    );

    const boundaries =
        environment.engine.getScientificBoundaries();

    assert.ok(Array.isArray(boundaries));

    assert.ok(Object.isFrozen(boundaries));

    assert.ok(boundaries.length >= 12);

    return {

        securityLimitationsDeclared: true,

        scientificBoundaries:
            boundaries.length,

        independentAuthenticityEstablished: false,

        permanentStorageGuaranteed: false,

        subscriberAccessControlEstablished: false

    };

}

// ============================================================
// END BLOCK 06
// ============================================================// ============================================================
// BLOCK 07
// Verification Execution and Scientific Reporting
// ============================================================

const VERIFICATION_TESTS = [

    ["T01", "Engine initialization",
        testEngineInitialization],

    ["T02", "Evidence registration",
        testEvidenceRegistration],

    ["T03", "Original evidence preservation",
        testOriginalEvidencePreservation],

    ["T04", "Evidence retrieval",
        testEvidenceRetrieval],

    ["T05", "Duplicate prevention",
        testDuplicatePrevention],

    ["T06", "Scientific status preservation",
        testScientificStatusPreservation],

    ["T07", "Invalid metadata rejection",
        testInvalidMetadataRejection],

    ["T08", "Invalid provenance rejection",
        testInvalidProvenanceRejection],

    ["T09", "Invalid evidence source rejection",
        testInvalidEvidenceSource],

    ["T10", "Corrupted evidence detection",
        testCorruptedEvidenceDetection],

    ["T11", "Manifest tamper detection",
        testManifestTamperDetection],

    ["T12", "Registry tamper detection",
        testRegistryTamperDetection],

    ["T13", "Registration lock protection",
        testRegistrationLockProtection],

    ["T14", "Existing record protection",
        testExistingRecordProtection],

    ["T15", "Orphaned archive detection",
        testOrphanedArchiveDetection],

    ["T16", "Orphaned evidence recovery",
        testOrphanedEvidenceRecovery],

    ["T17", "Duplicate recovery rejection",
        testDuplicateRecoveryRejection],

    ["T18", "Clean recovery inspection",
        testCleanRecoveryInspection],

    ["T19", "Symbolic link rejection",
        testSymbolicLinkRejection],

    ["T20", "Invalid identifier rejection",
        testInvalidIdentifierRejection],

    ["T21", "Malformed registry rejection",
        testMalformedRegistryRejection],

    ["T22", "Missing archived evidence detection",
        testMissingArchivedEvidence],

    ["T23", "Unexpected archive entry detection",
        testUnexpectedArchiveEntryDetection],

    ["T24", "Security boundary declarations",
        testSecurityBoundaryDeclarations]

];


function createVerificationReport(
    startedAt,
    executionMs
) {

    const passed = TEST_RESULTS.filter(

        result => result.status === "PASS"

    ).length;

    const failed = TEST_RESULTS.filter(

        result => result.status === "FAIL"

    ).length;

    const successful =

        TEST_RESULTS.length ===
            VERIFICATION_TESTS.length &&

        failed === 0 &&

        passed === VERIFICATION_TESTS.length;

    return {

        platform: "CipherGrid",

        module: MODULE,

        version: VERSION,

        targetModule: "CG-SEP-01",

        targetVersion: "0.1.0",

        verificationType:
            "ISOLATED_FUNCTIONAL_VERIFICATION",

        startedAt: startedAt,

        completedAt: utcTimestamp(),

        provenance: {

            runtime: "NODE_JS",

            nodeVersion: process.version,

            operatingSystem: os.platform(),

            architecture: os.arch(),

            gitCommit:
                process.env.GITHUB_SHA || null,

            workflowRunId:
                process.env.GITHUB_RUN_ID || null,

            engineSHA256: calculateSHA256(

                fs.readFileSync(ENGINE_FILE)

            ),

            verifierSHA256: calculateSHA256(

                fs.readFileSync(__filename)

            )

        },

        summary: {

            totalTests: VERIFICATION_TESTS.length,

            executedTests: TEST_RESULTS.length,

            passed: passed,

            failed: failed,

            executionMs: executionMs,

            overallStatus:
                successful ? "PASS" : "FAIL"

        },

        verification: {

            functionalVerification:
                successful ? "PASS" : "FAIL",

            syntheticEvidenceOnly: true,

            productionArchiveTested: false,

            independentExternalAudit: false,

            fullSecurityVerification: false,

            crashDurabilityVerified: false,

            permanentStorageVerified: false,

            subscriberAccessControlVerified: false,

            independentAuthenticityEstablished: false

        },

        limitations: [

            "Tests use isolated synthetic evidence.",

            "Functional verification is limited to executed cases.",

            "Full concurrent-process safety is not established.",

            "System-crash durability is not established.",

            "Coordinated evidence and registry tampering is not excluded.",

            "Permanent storage is not established.",

            "Subscriber access controls are not verified.",

            "Scientific authenticity is not independently established.",

            "Git ignore and deployment protection require separate verification."

        ],

        tests: TEST_RESULTS

    };

}


function saveVerificationReport(report) {

    const filename = path.join(

        __dirname,

        "ciphergrid-sep-verification-report-v01.json"

    );

    const content =
        JSON.stringify(report, null, 2) + "\n";

    fs.writeFileSync(filename, content, {

        encoding: "utf8",

        flag: "wx",

        mode: 0o600

    });

    return {

        filename: path.basename(filename),

        bytes: Buffer.byteLength(content),

        sha256: calculateSHA256(content)

    };

}


function runVerification() {

    const startedAt = utcTimestamp();

    const started = process.hrtime.bigint();

    console.log("========================================");

    console.log("CIPHERGRID CG-SEP VERIFICATION");

    console.log(`Version: ${VERSION}`);

    console.log(`Runtime: ${process.version}`);

    console.log("Synthetic evidence only.");

    console.log("========================================");

    for (const test of VERIFICATION_TESTS) {

        recordTest(

            test[0],

            test[1],

            test[2]

        );

    }

    const executionMs = Number(

        process.hrtime.bigint() - started

    ) / 1e6;

    const report = createVerificationReport(

        startedAt,

        executionMs

    );

    const saved = saveVerificationReport(report);

    console.log("========================================");

    console.log(`Total tests: ${report.summary.totalTests}`);

    console.log(`Passed: ${report.summary.passed}`);

    console.log(`Failed: ${report.summary.failed}`);

    console.log(

        `Execution: ${executionMs.toFixed(3)} ms`

    );

    console.log(

        `Overall status: ${report.summary.overallStatus}`

    );

    console.log(`Report: ${saved.filename}`);

    console.log(`Report bytes: ${saved.bytes}`);

    console.log(`Report SHA-256: ${saved.sha256}`);

    console.log("========================================");

    process.exitCode =

        report.summary.overallStatus === "PASS"

            ? 0

            : 1;

}


if (require.main === module) {

    try {

        runVerification();

    } catch (error) {

        console.error(

            "Verification execution failed:",

            error.message

        );

        process.exitCode = 1;

    }

}

// ============================================================
// END BLOCK 07
// END CG-SEP-TEST-01 v0.1.0
// ============================================================





