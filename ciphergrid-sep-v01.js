"use strict";

// ============================================================
// CIPHERGRID SCIENTIFIC EVIDENCE PRESERVATION
// Module: CG-SEP-01
// Version: 0.1.0
// BLOCK 01
// Foundation and Preservation Standards
// ============================================================

const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");

const VERSION = "0.1.0";
const MODULE = "CG-SEP-01";
const PLATFORM = "CipherGrid";

const ARCHIVE_ROOT = path.join(
    __dirname,
    "scientific-evidence"
);

const REGISTRY_FILE = path.join(
    ARCHIVE_ROOT,
    "registry.json"
);

const HASH_ALGORITHM = "sha256";

const VERIFICATION_STATUSES = Object.freeze([

    "UNVERIFIED",
    "INTERNALLY_VERIFIED",
    "NUMERICALLY_VERIFIED",
    "SYMBOLICALLY_VERIFIED",
    "FORMALLY_VERIFIED",
    "EXTERNALLY_VERIFIED",
    "EXPERIMENTALLY_VALIDATED",
    "FAILED"

]);

const EVIDENCE_TYPES = Object.freeze([

    "COMPUTATIONAL_EXECUTION",
    "NUMERICAL_VERIFICATION",
    "ADAPTIVE_REFINEMENT_EXECUTION",
    "SYMBOLIC_VERIFICATION",
    "FORMAL_PROOF",
    "EXPERIMENTAL_MEASUREMENT",
    "PERFORMANCE_BENCHMARK",
    "BOUNDARY_VERIFICATION",
    "SCIENTIFIC_REPORT"

]);

const SUPPORTED_PROTOCOLS = Object.freeze([

    "CG-SVP-01",
    "CG-SVP-02",
    "CG-SVP-03",
    "CG-SVP-04",
    "CG-SVP-05",
    "CG-SVP-06",
    "CG-SVP-07",
    "CG-SVP-08"

]);

const PRESERVATION_POLICY = Object.freeze({

    preserveOriginalEvidence: true,

    allowSilentOverwrite: false,

    requireIntegrityHash: true,

    requireExecutionProvenance: true,

    requireVerificationScope: true,

    requireScientificLimitations: true,

    automaticScientificPromotion: false,

    allowUnverifiedEvidence: true,

    allowFailedEvidence: true,

    allowAutomaticPublicDisclosure: false

});


function requireCondition(condition, message) {

    if (!condition) {

        throw new Error(message);

    }
}


function utcTimestamp() {

    return new Date().toISOString();

}


function createEvidenceId() {

    return `CG-SEP-${crypto.randomUUID()}`;

}


function calculateSHA256(filename) {

    requireCondition(

        fs.existsSync(filename),

        "Evidence file does not exist."

    );

    return crypto

        .createHash(HASH_ALGORITHM)

        .update(fs.readFileSync(filename))

        .digest("hex");

}


function getPreservationInfo() {

    return {

        platform: PLATFORM,

        module: MODULE,

        version: VERSION,

        hashAlgorithm: HASH_ALGORITHM,

        supportedProtocols: SUPPORTED_PROTOCOLS,

        evidenceTypes: EVIDENCE_TYPES,

        verificationStatuses: VERIFICATION_STATUSES,

        preservationPolicy: PRESERVATION_POLICY

    };

}

// ============================================================
// END BLOCK 01
// ============================================================
// ============================================================
// BLOCK 02
// Evidence Metadata, Provenance and Scientific Manifest
// ============================================================

function requireNonEmptyString(value, fieldName) {

    requireCondition(

        typeof value === "string" &&
        value.trim().length > 0,

        `Missing or invalid field: ${fieldName}`

    );

}


function validateSHA256(hash, fieldName) {

    requireCondition(

        typeof hash === "string" &&
        /^[a-f0-9]{64}$/i.test(hash),

        `Invalid SHA-256 fingerprint: ${fieldName}`

    );

}


function validateExecutionProvenance(provenance) {

    requireCondition(

        provenance &&
        typeof provenance === "object" &&
        !Array.isArray(provenance),

        "Execution provenance is required."

    );

    requireNonEmptyString(
        provenance.engine,
        "provenance.engine"
    );

    requireNonEmptyString(
        provenance.engineVersion,
        "provenance.engineVersion"
    );

    requireNonEmptyString(
        provenance.runtime,
        "provenance.runtime"
    );

    requireNonEmptyString(
        provenance.gitCommit,
        "provenance.gitCommit"
    );

    requireCondition(

        /^[a-f0-9]{40}$/i.test(
            provenance.gitCommit
        ),

        "Invalid source commit fingerprint."

    );

    validateSHA256(

        provenance.engineSHA256,

        "provenance.engineSHA256"

    );

    requireNonEmptyString(

        provenance.generatedAt,

        "provenance.generatedAt"

    );

    requireCondition(

        Number.isFinite(
            Date.parse(provenance.generatedAt)
        ),

        "Invalid provenance timestamp."

    );

    return true;

}


function validateScientificMetadata(metadata) {

    requireCondition(

        metadata &&
        typeof metadata === "object" &&
        !Array.isArray(metadata),

        "Scientific metadata is required."

    );

    requireNonEmptyString(

        metadata.sourceModule,

        "sourceModule"

    );

    requireNonEmptyString(

        metadata.sourceVersion,

        "sourceVersion"

    );

    requireCondition(

        SUPPORTED_PROTOCOLS.includes(
            metadata.protocol
        ),

        "Unsupported scientific verification protocol."

    );

    requireCondition(

        EVIDENCE_TYPES.includes(
            metadata.evidenceType
        ),

        "Unsupported scientific evidence type."

    );

    requireCondition(

        VERIFICATION_STATUSES.includes(
            metadata.verificationStatus
        ),

        "Invalid scientific verification status."

    );

    requireNonEmptyString(

        metadata.verificationScope,

        "verificationScope"

    );

    requireCondition(

        Array.isArray(
            metadata.scientificLimitations
        ) &&

        metadata.scientificLimitations.length > 0,

        "Scientific limitations must be documented."

    );

    for (const limitation of
        metadata.scientificLimitations) {

        requireNonEmptyString(

            limitation,

            "scientificLimitations"

        );

    }

    validateExecutionProvenance(
        metadata.provenance
    );

    return true;

}


function validateEvidenceSource(filename) {

    requireNonEmptyString(
        filename,
        "evidence filename"
    );

    const resolvedPath = path.resolve(filename);

    requireCondition(

        fs.existsSync(resolvedPath),

        "Evidence source file not found."

    );

    const information =
        fs.lstatSync(resolvedPath);

    requireCondition(

        information.isFile() &&
        !information.isSymbolicLink(),

        "Evidence source must be a regular file."

    );

    requireCondition(

        information.size > 0,

        "Empty evidence files cannot be preserved."

    );

    return {

        resolvedPath: resolvedPath,

        filename: path.basename(resolvedPath),

        bytes: information.size,

        sha256: calculateSHA256(resolvedPath)

    };

}


function createEvidenceManifest(
    filename,
    metadata
) {

    validateScientificMetadata(metadata);

    const source =
        validateEvidenceSource(filename);

    return {

        evidenceId: createEvidenceId(),

        platform: PLATFORM,

        preservationModule: MODULE,

        preservationVersion: VERSION,

        sourceModule: metadata.sourceModule,

        sourceVersion: metadata.sourceVersion,

        protocol: metadata.protocol,

        evidenceType: metadata.evidenceType,

        originalFilename: source.filename,

        originalSizeBytes: source.bytes,

        integrity: {

            algorithm: HASH_ALGORITHM,

            sha256: source.sha256,

            archiveVerified: false

        },

        provenance: JSON.parse(

            JSON.stringify(metadata.provenance)

        ),

        scientificVerification: {

            status: metadata.verificationStatus,

            scope: metadata.verificationScope,

            statusOrigin: "SOURCE_DECLARED",

            independentlyValidatedBySEP: false,

            automaticPromotion: false

        },

        scientificLimitations: [

            ...metadata.scientificLimitations

        ],

        confidentiality: {

            classification: "PRIVATE",

            publicDisclosureAuthorized: false

        },

        preservation: {

            manifestCreatedAt: utcTimestamp(),

            archivedAt: null,

            archivePath: null,

            status: "PENDING_ARCHIVE",

            originalEvidencePreserved: false

        }

    };

}

// ============================================================
// END BLOCK 02
// ============================================================
// ============================================================
// BLOCK 03
// Protected Archive and Cryptographic Integrity Enforcement
// ============================================================

function ensureProtectedDirectory(directory) {

    fs.mkdirSync(directory, {

        recursive: true,

        mode: 0o700

    });

    const information =
        fs.lstatSync(directory);

    requireCondition(

        information.isDirectory() &&
        !information.isSymbolicLink(),

        "Archive directory is invalid."

    );

    requireCondition(

        fs.realpathSync(directory) ===
        path.resolve(directory),

        "Symbolic-link archive paths are prohibited."

    );

    if (process.platform !== "win32") {

        fs.chmodSync(directory, 0o700);

    }

    return directory;

}


function initializeArchive() {

    ensureProtectedDirectory(
        ARCHIVE_ROOT
    );

    return {

        archiveRoot: ARCHIVE_ROOT,

        registryFile: REGISTRY_FILE,

        initialized: true

    };

}


function validateEvidenceId(evidenceId) {

    requireCondition(

        typeof evidenceId === "string" &&

        /^CG-SEP-[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i
            .test(evidenceId),

        "Invalid scientific evidence identifier."

    );

    return true;

}


function verifyArchivedFile(
    filename,
    expectedHash,
    expectedBytes
) {

    validateSHA256(

        expectedHash,

        "expected archive fingerprint"

    );

    const archived =
        validateEvidenceSource(filename);

    requireCondition(

        archived.bytes === expectedBytes,

        "Archived evidence size mismatch."

    );

    requireCondition(

        archived.sha256 === expectedHash,

        "Archived evidence integrity failure."

    );

    return {

        verified: true,

        algorithm: HASH_ALGORITHM,

        sha256: archived.sha256,

        bytes: archived.bytes,

        verifiedAt: utcTimestamp()

    };

}


function writeExclusiveJSON(filename, content) {

    const serialized =
        JSON.stringify(content, null, 2) + "\n";

    const temporaryFilename =
        `${filename}.${crypto.randomUUID()}.tmp`;

    let descriptor;
    let temporaryCreated = false;

    try {

        descriptor = fs.openSync(
            temporaryFilename,
            "wx",
            0o600
        );

        temporaryCreated = true;

        fs.writeFileSync(
            descriptor,
            serialized,
            "utf8"
        );

        fs.fsyncSync(descriptor);

        fs.closeSync(descriptor);

        descriptor = undefined;

        fs.linkSync(
            temporaryFilename,
            filename
        );

    } finally {

        if (descriptor !== undefined) {
            fs.closeSync(descriptor);
        }

        if (temporaryCreated) {
            fs.unlinkSync(temporaryFilename);
        }

    }

}

function preserveEvidence(
    filename,
    metadata
) {

    initializeArchive();

    const manifest =
        createEvidenceManifest(

            filename,

            metadata

        );

    validateEvidenceId(
        manifest.evidenceId
    );

    const sourcePath =
        path.resolve(filename);

    const evidenceDirectory =
        path.join(

            ARCHIVE_ROOT,

            manifest.evidenceId

        );

    const archivedFilename =
        path.join(

            evidenceDirectory,

            "original-evidence"

        );

    const manifestFilename =
        path.join(

            evidenceDirectory,

            "manifest.json"

        );

    let directoryCreated = false;

    try {

        fs.mkdirSync(

            evidenceDirectory,

            {

                recursive: false,

                mode: 0o700

            }

        );

        directoryCreated = true;

        fs.copyFileSync(

            sourcePath,

            archivedFilename,

            fs.constants.COPYFILE_EXCL

        );

        if (process.platform !== "win32") {

            fs.chmodSync(

                archivedFilename,

                0o600

            );

        }

        const archiveVerification =
            verifyArchivedFile(

                archivedFilename,

                manifest.integrity.sha256,

                manifest.originalSizeBytes

            );

        verifyArchivedFile(

            sourcePath,

            manifest.integrity.sha256,

            manifest.originalSizeBytes

        );

        manifest.integrity.archiveVerified =
            true;

        manifest.integrity.verifiedAt =
            archiveVerification.verifiedAt;

        manifest.preservation.archivedAt =
            utcTimestamp();

        manifest.preservation.archivePath =
            path.relative(

                ARCHIVE_ROOT,

                archivedFilename

            ).split(path.sep).join("/");

        manifest.preservation.status =
            "ARCHIVED";

        manifest.preservation
            .originalEvidencePreserved = true;

        writeExclusiveJSON(

            manifestFilename,

            manifest

        );

        return {

            evidenceId: manifest.evidenceId,

            status: "ARCHIVED",

            integrityVerified: true,

            manifest: manifest

        };

    } catch (error) {

        if (directoryCreated) {

            try {

                fs.rmSync(

                    evidenceDirectory,

                    {

                        recursive: true,

                        force: true

                    }

                );

            } catch (cleanupError) {

                throw new Error(

                    `Preservation failed: ${error.message}. ` +

                    `Archive cleanup failed: ${cleanupError.message}`

                );

            }

        }

        throw error;

    }

}

// ============================================================
// END BLOCK 03
// ============================================================
// ============================================================
// BLOCK 04
// Scientific Evidence Registry and Duplicate Detection
// ============================================================

const REGISTRY_DIRECTORY = path.join(

    ARCHIVE_ROOT,

    "registry"

);


function initializeRegistry() {

    initializeArchive();

    ensureProtectedDirectory(
        REGISTRY_DIRECTORY
    );

    return REGISTRY_DIRECTORY;

}


function readProtectedJSON(filename) {

    validateEvidenceSource(filename);

    const content = fs.readFileSync(

        filename,

        "utf8"

    );

    return JSON.parse(content);

}


function validateRegistryRecord(record) {

    requireCondition(

        record &&
        typeof record === "object" &&
        !Array.isArray(record),

        "Invalid registry record."

    );

    validateEvidenceId(
        record.evidenceId
    );
    requireNonEmptyString(
        record.sourceModule,
        "registry.sourceModule"
    );

    requireNonEmptyString(
        record.sourceVersion,
        "registry.sourceVersion"
    );

    requireCondition(
        SUPPORTED_PROTOCOLS.includes(record.protocol),
        "Invalid registry protocol."
    );

    requireCondition(
        EVIDENCE_TYPES.includes(record.evidenceType),
        "Invalid registry evidence type."
    );

    requireCondition(
        VERIFICATION_STATUSES.includes(
            record.verificationStatus
        ),
        "Invalid registry verification status."
    );

    requireCondition(
        Number.isSafeInteger(record.originalSizeBytes) &&
        record.originalSizeBytes > 0,
        "Invalid registry evidence size."
    );

    requireNonEmptyString(
        record.originalFilename,
        "registry.originalFilename"
    );

    requireCondition(
        path.basename(record.originalFilename) ===
        record.originalFilename &&
        !/[\\/]/.test(record.originalFilename),
        "Invalid registry filename."
    );

    requireCondition(
        typeof record.gitCommit === "string" &&
        /^[a-f0-9]{40}$/i.test(record.gitCommit),
        "Invalid registry commit fingerprint."
    );

    requireCondition(
        record.statusOrigin === "SOURCE_DECLARED",
        "Invalid scientific status origin."
    );

    requireNonEmptyString(
        record.registeredAt,
        "registry.registeredAt"
    );

    validateSHA256(

        record.evidenceSHA256,

        "registry evidence fingerprint"

    );

    validateSHA256(

        record.manifestSHA256,

        "registry manifest fingerprint"

    );

    requireCondition(

        record.status === "REGISTERED",

        "Invalid registry status."

    );

    requireCondition(

        record.publicDisclosureAuthorized === false,

        "Unauthorized disclosure status."

    );

    requireCondition(

        Number.isFinite(
            Date.parse(record.registeredAt)
        ),

        "Invalid registration timestamp."

    );

    return true;

}


function loadRegistryRecords() {

    initializeRegistry();

    const entries = fs.readdirSync(

        REGISTRY_DIRECTORY,

        {

            withFileTypes: true

        }

    );

    const records = [];

    const identifiers = new Set();

    for (const entry of entries) {

        requireCondition(

            entry.isFile() &&
            !entry.isSymbolicLink() &&
            entry.name.endsWith(".json"),

            "Unexpected registry entry."

        );

        const filename = path.join(

            REGISTRY_DIRECTORY,

            entry.name

        );

        const record =
            readProtectedJSON(filename);

        validateRegistryRecord(record);

        requireCondition(

            entry.name ===
            `${record.evidenceId}.json`,

            "Registry filename mismatch."

        );

        requireCondition(

            !identifiers.has(
                record.evidenceId
            ),

            "Duplicate registry identifier."

        );

        identifiers.add(
            record.evidenceId
        );

        records.push(record);

    }

    return records.sort(

        (a, b) =>

            a.registeredAt.localeCompare(
                b.registeredAt
            )

    );

}


function findDuplicateEvidence(
    sha256,
    metadata
) {

    validateSHA256(

        sha256,

        "duplicate detection fingerprint"

    );

    return loadRegistryRecords().filter(

        record =>

            record.evidenceSHA256 === sha256 &&

            record.sourceModule ===
                metadata.sourceModule &&

            record.sourceVersion ===
                metadata.sourceVersion &&

            record.protocol ===
                metadata.protocol &&

            record.evidenceType ===
                metadata.evidenceType &&

            record.gitCommit ===
                metadata.provenance.gitCommit

    );

}


function registerArchivedEvidence(manifest) {

    initializeRegistry();

    validateEvidenceId(
        manifest.evidenceId
    );

    requireCondition(

        manifest.preservation.status ===
            "ARCHIVED" &&

        manifest.integrity.archiveVerified === true,

        "Evidence must be archived before registration."

    );

    const evidenceDirectory = path.join(

        ARCHIVE_ROOT,

        manifest.evidenceId

    );

    ensureProtectedDirectory(
        evidenceDirectory
    );

    const manifestFilename = path.join(

        evidenceDirectory,

        "manifest.json"

    );

    const evidenceFilename = path.join(

        evidenceDirectory,

        "original-evidence"

    );

    const storedManifest =
        readProtectedJSON(manifestFilename);

    requireCondition(

        JSON.stringify(storedManifest) ===
        JSON.stringify(manifest),

        "Stored manifest mismatch."

    );

    verifyArchivedFile(

        evidenceFilename,

        manifest.integrity.sha256,

        manifest.originalSizeBytes

    );

    const record = {

        evidenceId:
            manifest.evidenceId,

        sourceModule:
            manifest.sourceModule,

        sourceVersion:
            manifest.sourceVersion,

        protocol:
            manifest.protocol,

        evidenceType:
            manifest.evidenceType,

        evidenceSHA256:
            manifest.integrity.sha256,

        manifestSHA256:
            calculateSHA256(manifestFilename),

        originalFilename:
            manifest.originalFilename,

        originalSizeBytes:
            manifest.originalSizeBytes,

        gitCommit:
            manifest.provenance.gitCommit,

        verificationStatus:
            manifest.scientificVerification.status,

        statusOrigin:
            "SOURCE_DECLARED",

        publicDisclosureAuthorized:
            false,

        registeredAt:
            utcTimestamp(),

        status:
            "REGISTERED"

    };

    validateRegistryRecord(record);

    const registryFilename = path.join(

        REGISTRY_DIRECTORY,

        `${record.evidenceId}.json`

    );

    writeExclusiveJSON(

        registryFilename,

        record

    );

    return record;

}

function getRegistrySummary() {

    const records =
        loadRegistryRecords();

    const verificationStatuses = {};

    const sourceModules = {};

    let totalEvidenceBytes = 0;

    for (const record of records) {

        const status =
            record.verificationStatus;

        const sourceModule =
            record.sourceModule;

        verificationStatuses[status] =

            (verificationStatuses[status] || 0) + 1;

        sourceModules[sourceModule] =

            (sourceModules[sourceModule] || 0) + 1;

        totalEvidenceBytes +=
            record.originalSizeBytes;

    }

    return {

        platform: PLATFORM,

        module: MODULE,

        version: VERSION,

        totalRegisteredEvidence:
            records.length,

        totalEvidenceBytes:
            totalEvidenceBytes,

        verificationStatuses:
            verificationStatuses,

        sourceModules:
            sourceModules,

        registryType:
            "APPEND_ONLY_RECORDS",

        generatedAt:
            utcTimestamp()

    };

}

// ============================================================
// END BLOCK 04
// ============================================================
// ============================================================
// BLOCK 05
// Evidence Retrieval, Archive Auditing and Tamper Detection
// ============================================================

function retrieveRegistryRecord(evidenceId) {

    validateEvidenceId(evidenceId);

    initializeRegistry();

    const filename = path.join(

        REGISTRY_DIRECTORY,

        `${evidenceId}.json`

    );

    const record = readProtectedJSON(filename);

    validateRegistryRecord(record);

    requireCondition(

        record.evidenceId === evidenceId,

        "Registry identifier mismatch."

    );

    return record;

}


function auditEvidence(evidenceId) {

    validateEvidenceId(evidenceId);

    const record =
        retrieveRegistryRecord(evidenceId);

    const evidenceDirectory = path.join(

        ARCHIVE_ROOT,

        evidenceId

    );

    requireCondition(

        fs.existsSync(evidenceDirectory),

        "Registered evidence directory is missing."

    );

    const directoryInformation =
        fs.lstatSync(evidenceDirectory);

    requireCondition(

        directoryInformation.isDirectory() &&
        !directoryInformation.isSymbolicLink(),

        "Invalid evidence directory."

    );

    requireCondition(

        fs.realpathSync(evidenceDirectory) ===
        path.resolve(evidenceDirectory),

        "Unsafe evidence directory path."

    );

    const manifestFilename = path.join(

        evidenceDirectory,

        "manifest.json"

    );

    const evidenceFilename = path.join(

        evidenceDirectory,

        "original-evidence"

    );

    const manifestSource =
        validateEvidenceSource(manifestFilename);

    requireCondition(

        manifestSource.sha256 ===
        record.manifestSHA256,

        "Manifest integrity failure."

    );

    const manifest =
        readProtectedJSON(manifestFilename);

    requireCondition(

        manifest.evidenceId === evidenceId,

        "Manifest identifier mismatch."

    );

    validateScientificMetadata({

        sourceModule: manifest.sourceModule,

        sourceVersion: manifest.sourceVersion,

        protocol: manifest.protocol,

        evidenceType: manifest.evidenceType,

        verificationStatus:
            manifest.scientificVerification.status,

        verificationScope:
            manifest.scientificVerification.scope,

        scientificLimitations:
            manifest.scientificLimitations,

        provenance: manifest.provenance

    });

    requireCondition(

        manifest.sourceModule ===
            record.sourceModule &&

        manifest.sourceVersion ===
            record.sourceVersion &&

        manifest.protocol ===
            record.protocol &&

        manifest.evidenceType ===
            record.evidenceType &&

        manifest.provenance.gitCommit ===
            record.gitCommit &&

        manifest.originalFilename ===
            record.originalFilename &&

        manifest.originalSizeBytes ===
            record.originalSizeBytes &&

        manifest.scientificVerification.status ===
            record.verificationStatus,

        "Registry and manifest metadata mismatch."

    );

    requireCondition(

        manifest.integrity.algorithm ===
            HASH_ALGORITHM &&

        manifest.integrity.sha256 ===
            record.evidenceSHA256,

        "Evidence fingerprint mismatch."

    );

    requireCondition(

        manifest.preservation.status ===
            "ARCHIVED" &&

        manifest.preservation
            .originalEvidencePreserved === true &&

        manifest.integrity.archiveVerified === true,

        "Invalid preservation status."

    );

    requireCondition(

        manifest.preservation.archivePath ===
            `${evidenceId}/original-evidence`,

        "Invalid manifest archive path."

    );

    requireCondition(

        manifest.confidentiality.classification ===
            "PRIVATE" &&

        manifest.confidentiality
            .publicDisclosureAuthorized === false,

        "Confidentiality policy violation."

    );

    requireCondition(

        manifest.scientificVerification.statusOrigin ===
            "SOURCE_DECLARED" &&

        manifest.scientificVerification
            .automaticPromotion === false &&

        manifest.scientificVerification
            .independentlyValidatedBySEP === false,

        "Unauthorized scientific verification promotion."

    );

    const verification = verifyArchivedFile(

        evidenceFilename,

        record.evidenceSHA256,

        record.originalSizeBytes

    );

    return {

        evidenceId: evidenceId,

        auditStatus: "PASS",

        evidenceIntegrity: true,

        manifestIntegrity: true,

        registryConsistency: true,

        confidentialityPolicyPreserved: true,

        scientificStatusPreserved: true,

        verificationStatus:
            record.verificationStatus,

        independentlyValidatedBySEP: false,

        sha256: verification.sha256,

        bytes: verification.bytes,

        auditedAt: utcTimestamp()

    };

}


function retrieveEvidence(evidenceId) {

    const audit = auditEvidence(evidenceId);

    requireCondition(

        audit.auditStatus === "PASS",

        "Evidence retrieval blocked by integrity failure."

    );

    const directory = path.join(

        ARCHIVE_ROOT,

        evidenceId

    );

    const evidenceFilename = path.join(

        directory,

        "original-evidence"

    );

    const evidence = fs.readFileSync(

        evidenceFilename

    );

    const retrievedHash = crypto

        .createHash(HASH_ALGORITHM)

        .update(evidence)

        .digest("hex");

    requireCondition(

        retrievedHash === audit.sha256 &&

        evidence.length === audit.bytes,

        "Evidence changed during retrieval."

    );

    return {

        evidenceId: evidenceId,

        retrievalStatus: "INTEGRITY_VERIFIED",

        registryRecord:
            retrieveRegistryRecord(evidenceId),

        audit: audit,

        evidence: evidence

    };

}


function auditEntireArchive() {

    const records = loadRegistryRecords();

    const registeredIds = new Set(

        records.map(record => record.evidenceId)

    );

    const results = [];

    const orphanedArchives = [];

    const unexpectedEntries = [];

    for (const record of records) {

        try {

            results.push(

                auditEvidence(record.evidenceId)

            );

        } catch (error) {

            results.push({

                evidenceId: record.evidenceId,

                auditStatus: "FAIL",

                error: error.message,

                auditedAt: utcTimestamp()

            });

        }

    }

    const entries = fs.readdirSync(

        ARCHIVE_ROOT,

        {

            withFileTypes: true

        }

    );

    for (const entry of entries) {

        if (

            entry.name === "registry" &&

            entry.isDirectory() &&

            !entry.isSymbolicLink()

        ) {

            continue;

        }

        if (

            entry.isDirectory() &&

            !entry.isSymbolicLink() &&

            /^CG-SEP-[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i
                .test(entry.name)

        ) {

            if (!registeredIds.has(entry.name)) {

                orphanedArchives.push(entry.name);

            }

        } else {

            unexpectedEntries.push(entry.name);

        }

    }

    const passed = results.filter(

        result => result.auditStatus === "PASS"

    ).length;

    const failed = results.filter(

        result => result.auditStatus === "FAIL"

    ).length;

    const overallStatus =

        failed > 0 ||

        orphanedArchives.length > 0 ||

        unexpectedEntries.length > 0

            ? "FAIL"

            : records.length === 0

                ? "EMPTY"

                : "PASS";

    return {

        platform: PLATFORM,

        module: MODULE,

        version: VERSION,

        auditType: "COMPLETE_ARCHIVE_AUDIT",

        totalRegisteredEvidence: records.length,

        passed: passed,

        failed: failed,

        orphanedArchives: orphanedArchives,

        unexpectedEntries: unexpectedEntries,

        overallStatus: overallStatus,

        independentlyValidatedBySEP: false,

        auditedAt: utcTimestamp(),

        results: results

    };

}

// ============================================================
// END BLOCK 05
// ============================================================
// ============================================================
// BLOCK 06
// Transaction Protection and Archive Recovery
// ============================================================

const REGISTRATION_LOCK = path.join(

    ARCHIVE_ROOT,

    ".registration-lock"

);


function acquireRegistrationLock() {

    initializeArchive();

    const token = crypto.randomUUID();

    try {

        fs.mkdirSync(

            REGISTRATION_LOCK,

            {

                recursive: false,

                mode: 0o700

            }

        );

    } catch (error) {

        if (error.code === "EEXIST") {

            throw new Error(

                "Registration blocked: archive lock exists."

            );

        }

        throw error;

    }

    try {

        writeExclusiveJSON(

            path.join(

                REGISTRATION_LOCK,

                "owner.json"

            ),

            {

                token: token,

                processId: process.pid,

                acquiredAt: utcTimestamp()

            }

        );

    } catch (error) {

        fs.rmSync(

            REGISTRATION_LOCK,

            {

                recursive: true,

                force: true

            }

        );

        throw error;

    }

    return token;

}


function releaseRegistrationLock(token) {

    requireNonEmptyString(

        token,

        "registration lock token"

    );

    const information =
        fs.lstatSync(REGISTRATION_LOCK);

    requireCondition(

        information.isDirectory() &&
        !information.isSymbolicLink(),

        "Unsafe registration lock."

    );

    const owner = readProtectedJSON(

        path.join(

            REGISTRATION_LOCK,

            "owner.json"

        )

    );

    requireCondition(

        owner.token === token &&

        owner.processId === process.pid,

        "Registration lock ownership mismatch."

    );

    fs.unlinkSync(

        path.join(

            REGISTRATION_LOCK,

            "owner.json"

        )

    );

    fs.rmdirSync(REGISTRATION_LOCK);

}


function withRegistrationLock(operation) {

    requireCondition(

        typeof operation === "function",

        "Invalid registration operation."

    );

    const token =
        acquireRegistrationLock();

    try {

        return operation();

    } finally {

        releaseRegistrationLock(token);

    }

}


function registerEvidenceTransaction(
    filename,
    metadata
) {

    return withRegistrationLock(() => {

        validateScientificMetadata(metadata);

        const source =
            validateEvidenceSource(filename);

        const duplicates =
            findDuplicateEvidence(

                source.sha256,

                metadata

            );

        if (duplicates.length > 0) {

            for (const duplicate of duplicates) {

                auditEvidence(
                    duplicate.evidenceId
                );

            }

            return {

                status: "DUPLICATE_DETECTED",

                registered: false,

                integrityVerified: true,

                existingRecords: duplicates

            };

        }

        const archived =
            preserveEvidence(

                filename,

                metadata

            );

        requireCondition(

            archived.manifest.integrity.sha256 ===
            source.sha256,

            "Source evidence changed during registration."

        );

        const record =
            registerArchivedEvidence(

                archived.manifest

            );

        const audit =
            auditEvidence(

                archived.evidenceId

            );

        requireCondition(

            audit.auditStatus === "PASS",

            "Post-registration integrity audit failed."

        );

        return {

            status: "REGISTERED",

            registered: true,

            evidenceId: archived.evidenceId,

            integrityVerified: true,

            transactionStatus: "COMPLETED",

            manifest: archived.manifest,

            registryRecord: record,

            audit: audit

        };

    });

}


function inspectRegistrationLock() {

    initializeArchive();

    if (!fs.existsSync(REGISTRATION_LOCK)) {

        return {

            locked: false,

            status: "AVAILABLE"

        };

    }

    const information =
        fs.lstatSync(REGISTRATION_LOCK);

    requireCondition(

        information.isDirectory() &&
        !information.isSymbolicLink(),

        "Unsafe registration lock detected."

    );

    const ownerFilename = path.join(

        REGISTRATION_LOCK,

        "owner.json"

    );

    if (!fs.existsSync(ownerFilename)) {

        return {

            locked: true,

            status: "INCOMPLETE_LOCK",

            manualReviewRequired: true

        };

    }

    const owner =
        readProtectedJSON(ownerFilename);

    return {

        locked: true,

        status: "LOCK_PRESENT",

        processId: owner.processId,

        acquiredAt: owner.acquiredAt,

        manualReviewRequired: true

    };

}


function inspectArchiveRecovery() {

    const lock = inspectRegistrationLock();

    if (lock.locked) {

        return {
            recoveryStatus: "BLOCKED_BY_LOCK",
            lock: lock,
            automaticRecovery: false,
            manualReviewRequired: true
        };

    }

    return withRegistrationLock(() => {

        const audit = auditEntireArchive();

        const unexpectedEntries =
            audit.unexpectedEntries.filter(
                entry => entry !== ".registration-lock"
            );

        const reviewRequired =
            audit.failed > 0 ||
            audit.orphanedArchives.length > 0 ||
            unexpectedEntries.length > 0;

        return {

            recoveryStatus: reviewRequired
                ? "REVIEW_REQUIRED"
                : "NO_RECOVERY_REQUIRED",

            orphanedArchives:
                audit.orphanedArchives,

            unexpectedEntries:
                unexpectedEntries,

            failedAudits:
                audit.results.filter(
                    result => result.auditStatus === "FAIL"
                ),

            automaticRecovery: false,

            evidenceDeleted: false,

            inspectedAt: utcTimestamp()

        };

    });

}


function recoverOrphanedEvidence(evidenceId) {

    validateEvidenceId(evidenceId);

    return withRegistrationLock(() => {

        const records =
            loadRegistryRecords();

        requireCondition(

            !records.some(

                record =>
                    record.evidenceId === evidenceId

            ),

            "Evidence is already registered."

        );

        const directory = path.join(

            ARCHIVE_ROOT,

            evidenceId

        );

        requireCondition(

            fs.existsSync(directory),

            "Orphaned evidence directory not found."

        );

        const information =
            fs.lstatSync(directory);

        requireCondition(

            information.isDirectory() &&

            !information.isSymbolicLink() &&

            fs.realpathSync(directory) ===
                path.resolve(directory),

            "Unsafe recovery directory."

        );

        const manifest = readProtectedJSON(

            path.join(

                directory,

                "manifest.json"

            )

        );

        requireCondition(

            manifest.evidenceId === evidenceId,

            "Recovery identifier mismatch."

        );

        validateScientificMetadata({

            sourceModule: manifest.sourceModule,

            sourceVersion: manifest.sourceVersion,

            protocol: manifest.protocol,

            evidenceType: manifest.evidenceType,

            verificationStatus:
                manifest.scientificVerification.status,

            verificationScope:
                manifest.scientificVerification.scope,

            scientificLimitations:
                manifest.scientificLimitations,

            provenance: manifest.provenance

        });

        requireCondition(

            manifest.confidentiality.classification ===
                "PRIVATE" &&

            manifest.confidentiality
                .publicDisclosureAuthorized === false,

            "Recovery confidentiality violation."

        );

        requireCondition(

            manifest.scientificVerification.statusOrigin ===
                "SOURCE_DECLARED" &&

            manifest.scientificVerification
                .automaticPromotion === false &&

            manifest.scientificVerification
                .independentlyValidatedBySEP === false,

            "Recovery scientific status violation."

        );

        requireCondition(

            manifest.preservation.status ===
                "ARCHIVED" &&

            manifest.preservation
                .originalEvidencePreserved === true &&

            manifest.preservation.archivePath ===
                `${evidenceId}/original-evidence` &&

            manifest.integrity.algorithm ===
                HASH_ALGORITHM &&

            manifest.integrity.archiveVerified === true,

            "Invalid recovery preservation metadata."

        );

        verifyArchivedFile(

            path.join(

                directory,

                "original-evidence"

            ),

            manifest.integrity.sha256,

            manifest.originalSizeBytes

        );
        const duplicates = findDuplicateEvidence(

            manifest.integrity.sha256,

            {
                sourceModule: manifest.sourceModule,

                sourceVersion: manifest.sourceVersion,

                protocol: manifest.protocol,

                evidenceType: manifest.evidenceType,

                provenance: manifest.provenance
            }

        );

        for (const duplicate of duplicates) {

            auditEvidence(duplicate.evidenceId);

        }

        requireCondition(

            duplicates.length === 0,

            "Recovery blocked: duplicate evidence already registered."

        );

        const record =
            registerArchivedEvidence(manifest);

        const audit =
            auditEvidence(evidenceId);

        return {

            evidenceId: evidenceId,

            recoveryStatus: "RECOVERED",

            integrityVerified: true,

            authenticityIndependentlyEstablished: false,

            registryRecord: record,

            audit: audit,

            recoveredAt: utcTimestamp()

        };

    });

}

// ============================================================
// END BLOCK 06
// ============================================================
// ============================================================
// BLOCK 07
// Protected Public Interface and Final Enforcement
// ============================================================

function registerScientificEvidence(
    filename,
    metadata
) {

    return registerEvidenceTransaction(

        filename,

        metadata

    );

}


function retrieveScientificEvidence(evidenceId) {

    return withRegistrationLock(() => {

        return retrieveEvidence(evidenceId);

    });

}


function verifyScientificEvidence(evidenceId) {

    return withRegistrationLock(() => {

        return auditEvidence(evidenceId);

    });

}


function auditScientificArchive() {

    return withRegistrationLock(() => {

        const report = auditEntireArchive();

        report.unexpectedEntries =
            report.unexpectedEntries.filter(

                entry =>
                    entry !== ".registration-lock"

            );

        report.overallStatus =

            report.failed > 0 ||

            report.orphanedArchives.length > 0 ||

            report.unexpectedEntries.length > 0

                ? "FAIL"

                : report.totalRegisteredEvidence === 0

                    ? "EMPTY"

                    : "PASS";

        return report;

    });

}


function getScientificRegistrySummary() {

    return withRegistrationLock(() => {

        return getRegistrySummary();

    });

}


function listScientificEvidence() {

    return withRegistrationLock(() => {

        return loadRegistryRecords();

    });

}


function getScientificBoundaries() {

    return Object.freeze([

        "Evidence preservation is not scientific validation.",

        "Scientific verification statuses originate from source evidence.",

        "SHA-256 establishes integrity against recorded fingerprints.",

        "Recorded fingerprints do not independently establish authenticity.",

        "Preservation does not establish scientific novelty.",

        "Preservation does not establish formal mathematical proof.",

        "Preservation does not establish physical validation.",

        "Local archive storage is not guaranteed permanent.",

        "Local filesystem permissions are not subscriber access controls.",

        "Registration locking coordinates approved module operations.",

        "Interrupted transactions may require manual recovery.",

        "Automatic public disclosure is prohibited."

    ]);

}


function getEngineInfo() {

    return {

        ...getPreservationInfo(),

        name:
            "Scientific Evidence Preservation Engine",

        architecture:
            "LOCAL_FILESYSTEM_ARCHIVE",

        registryArchitecture:
            "APPEND_ONLY_RECORDS",

        supportedOperations: [

            "EVIDENCE_REGISTRATION",

            "DUPLICATE_DETECTION",

            "PROVENANCE_PRESERVATION",

            "MANIFEST_GENERATION",

            "CRYPTOGRAPHIC_INTEGRITY",

            "EVIDENCE_RETRIEVAL",

            "INDIVIDUAL_EVIDENCE_AUDIT",

            "COMPLETE_ARCHIVE_AUDIT",

            "REGISTRY_SUMMARY",

            "TRANSACTION_LOCKING",

            "RECOVERY_INSPECTION",

            "ORPHAN_RECOVERY"

        ],

        security: {

            exclusiveFileCreation: true,

            registrationLocking: true,

            integrityVerification: true,

            automaticScientificPromotion: false,

            automaticPublicDisclosure: false,

            independentAuthenticityVerification: false,

            subscriberAccessControl: false,

            immutableStorage: false,

            permanentStorageGuaranteed: false

        },

        scientificBoundaries:
            getScientificBoundaries(),

        implementationStatus:
            "AWAITING_VERIFICATION",

        independentlyVerified:
            false

    };

}


const CGSEP = Object.freeze({

    VERSION: VERSION,

    MODULE: MODULE,

    getEngineInfo:
        getEngineInfo,

    getScientificBoundaries:
        getScientificBoundaries,

    registerEvidence:
        registerScientificEvidence,

    retrieveEvidence:
        retrieveScientificEvidence,

    verifyEvidence:
        verifyScientificEvidence,

    auditArchive:
        auditScientificArchive,

    getRegistrySummary:
        getScientificRegistrySummary,

    listEvidence:
        listScientificEvidence,

    inspectRegistrationLock:
        inspectRegistrationLock,

    inspectRecovery:
        inspectArchiveRecovery,

    recoverEvidence:
        recoverOrphanedEvidence

});


module.exports = CGSEP;

// ============================================================
// END BLOCK 07
// END CG-SEP-01 v0.1.0
// ============================================================