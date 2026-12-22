# ============================================================
# CIPHERGRID INDEPENDENT ADAPTIVE REFINEMENT VERIFICATION
# Module: CG-ADI
# Version: 0.2.0
# Protocol: CG-SVP-02
# ============================================================

import math
import json
import sys
import time
import platform

from datetime import datetime, timezone
from pathlib import Path
from itertools import combinations

VERSION = "0.2.0"
MODULE = "CG-ADI"
PROTOCOL = "CG-SVP-02"

EPSILON = 1e-9

MAX_REFINEMENT_DEPTH = 6
MIN_REFINEMENT_RESOLUTION = 1e-6
MAX_PAIR_EVALUATIONS = 1_000_000
MAX_FOLLOW_UP_INVESTIGATIONS = 32

REPORT_FILE = Path(
    "ciphergrid-adi-refinement-report-v02.json"
)

ENGINE_EVIDENCE_FILE = Path(
    "ciphergrid-adi-refinement-evidence-v02.json"
)

RELATIONSHIPS = (
    "Coincident",
    "Intersection",
    "External Tangency",
    "Internal Tangency",
    "Containment",
    "Separation",
)

TEST_RESULTS = []


def utc_timestamp():
    return datetime.now(timezone.utc).isoformat()


def require(condition, message):
    if not condition:
        raise AssertionError(message)


def record_test(test_id, description, test_function):
    started = time.perf_counter()

    try:
        evidence = test_function()

        result = {
            "testId": test_id,
            "description": description,
            "status": "PASS",
            "evidence": evidence,
        }

    except Exception as error:
        result = {
            "testId": test_id,
            "description": description,
            "status": "FAIL",
            "error": str(error),
        }

    result["executionMs"] = (
        time.perf_counter() - started
    ) * 1000

    TEST_RESULTS.append(result)

    print(
        f"{result['status']} | "
        f"{test_id} | {description}"
    )

    return result


# ============================================================
# END BLOCK 01
# ============================================================
# ============================================================
# BLOCK 02
# Independent Analytical Geometry and Threshold Reference
# ============================================================

def numerical_tolerance(*values):
    return EPSILON * max(
        1.0,
        *(abs(value) for value in values)
    )


def independent_geometry(parameters):

    count = parameters["count"]
    scale = parameters["scale"]
    angle = parameters["angle"]
    rotation = parameters.get("rotation", 0)
    growth = parameters.get("growth", 1)

    objects = []

    for index in range(count):

        magnitude = scale * index ** (growth / 2)

        phase = math.radians(
            index * angle + rotation
        )

        position = complex(
            magnitude * math.cos(phase),
            magnitude * math.sin(phase)
        )

        objects.append({
            "index": index,
            "position": position,
        })

    return objects


def independent_pair_registry(parameters):

    objects = independent_geometry(parameters)

    registry = {}

    for first, second in combinations(objects, 2):

        i = first["index"]
        j = second["index"]

        distance = abs(
            second["position"] -
            first["position"]
        )

        pair_id = f"CG-P-{i:03d}-{j:03d}"

        registry[pair_id] = {
            "pairId": pair_id,
            "indexA": i,
            "indexB": j,
            "distance": distance,
            "criticalRadius": distance / 2,
        }

    expected = math.comb(
        parameters["count"], 2
    )

    require(
        len(registry) == expected,
        "Independent pair count mismatch."
    )

    return registry


def independent_relationship(distance, radius):

    require(
        math.isfinite(distance) and distance >= 0,
        "Invalid independent distance."
    )

    require(
        math.isfinite(radius) and radius > 0,
        "Invalid independent radius."
    )

    tolerance = numerical_tolerance(
        distance, radius, radius
    )

    if distance <= tolerance:
        return "Coincident"

    signed_gap = distance - 2 * radius

    if signed_gap > tolerance:
        return "Separation"

    if signed_gap < -tolerance:
        return "Intersection"

    return "External Tangency"


def independent_thresholds(registry, parameters):

    lower = parameters["radiusStart"]
    upper = parameters["radiusEnd"]

    thresholds = []

    for pair in registry.values():

        distance = pair["distance"]
        radius = pair["criticalRadius"]

        if distance <= numerical_tolerance(distance):
            continue

        if lower <= radius <= upper:

            thresholds.append({
                "pairId": pair["pairId"],
                "distance": distance,
                "radius": radius,
            })

    return sorted(
        thresholds,
        key=lambda item: item["radius"]
    )


def independent_sample_radii(parameters):

    start = parameters["radiusStart"]
    end = parameters["radiusEnd"]
    step = parameters["radiusStep"]

    count = math.floor(
        (end - start) / step + EPSILON
    ) + 1

    return [
        float(format(start + i * step, ".15g"))
        for i in range(count)
    ]


def exhaustive_threshold_coverage(
    thresholds,
    sample_radii
):

    results = {}

    for threshold in thresholds:

        distance = threshold["distance"]
        radius = threshold["radius"]

        observed = any(
            independent_relationship(
                distance, sample
            ) == "External Tangency"

            for sample in sample_radii
        )

        if observed:
            coverage = "SAMPLED"

        elif radius > sample_radii[-1]:
            coverage = "BEYOND_LAST_SAMPLE"

        else:
            coverage = "BETWEEN_SAMPLES"

        results[threshold["pairId"]] = {
            "radius": radius,
            "sampled": observed,
            "coverage": coverage,
        }

    return results


# ============================================================
# END BLOCK 02
# ============================================================
# ============================================================
# BLOCK 03
# Independent Transition Detection and Refinement Reference
# ============================================================

def independent_transitions(registry, sample_radii):

    transitions = {}

    for pair_id, pair in registry.items():

        distance = pair["distance"]

        previous_radius = sample_radii[0]

        previous_state = independent_relationship(
            distance, previous_radius
        )

        for radius in sample_radii[1:]:

            current_state = independent_relationship(
                distance, radius
            )

            if current_state != previous_state:

                key = (
                    pair_id,
                    previous_radius,
                    radius
                )

                transitions[key] = {
                    "pairId": pair_id,
                    "fromRadius": previous_radius,
                    "toRadius": radius,
                    "relationshipBefore": previous_state,
                    "relationshipAfter": current_state,
                    "criticalRadius": distance / 2,
                }

            previous_radius = radius
            previous_state = current_state

    return transitions


def independent_refinement(
    distance,
    lower,
    upper
):

    require(
        0 < lower < upper,
        "Invalid independent refinement interval."
    )

    pending = [(lower, upper, 0)]

    findings = []

    evaluations = 0

    while pending:

        left, right, depth = pending.pop()

        before = independent_relationship(
            distance, left
        )

        after = independent_relationship(
            distance, right
        )

        evaluations += 2

        width = right - left

        finding = {
            "fromRadius": left,
            "toRadius": right,
            "intervalWidth": width,
            "relationshipBefore": before,
            "relationshipAfter": after,
            "refinementDepth": depth,
        }

        if before == after:

            status = "NO_ENDPOINT_TRANSITION"

        elif width <= MIN_REFINEMENT_RESOLUTION:

            status = "RESOLUTION_REACHED"

        elif depth >= MAX_REFINEMENT_DEPTH:

            status = "DEPTH_LIMIT_REACHED"

        else:

            midpoint = left + width / 2

            middle = independent_relationship(
                distance, midpoint
            )

            evaluations += 1

            if middle != after:

                pending.append(
                    (midpoint, right, depth + 1)
                )

            if before != middle:

                pending.append(
                    (left, midpoint, depth + 1)
                )

            continue

        finding["investigationStatus"] = status

        findings.append(finding)

    findings.sort(
        key=lambda item: (
            item["fromRadius"],
            item["toRadius"]
        )
    )

    return {
        "findings": findings,
        "evaluations": evaluations,
        "originalIntervalWidth": upper - lower,
        "criticalRadius": distance / 2,
    }


def verify_refinement_geometry(
    finding,
    distance,
    original_lower,
    original_upper
):

    lower = finding["fromRadius"]
    upper = finding["toRadius"]
    width = finding["intervalWidth"]
    depth = finding["refinementDepth"]

    require(
        original_lower <= lower < upper
        <= original_upper,
        "Refinement escaped original interval."
    )

    require(
        0 <= depth <= MAX_REFINEMENT_DEPTH,
        "Maximum refinement depth exceeded."
    )

    require(
        math.isclose(
            width,
            upper - lower,
            rel_tol=1e-12,
            abs_tol=1e-15
        ),
        "Refinement width mismatch."
    )

    expected_width = (
        original_upper - original_lower
    ) / (2 ** depth)

    require(
        math.isclose(
            width,
            expected_width,
            rel_tol=1e-8,
            abs_tol=1e-14
        ),
        "Incorrect interval convergence."
    )

    before = independent_relationship(
        distance, lower
    )

    after = independent_relationship(
        distance, upper
    )

    require(
        finding["relationshipBefore"] == before,
        "Lower endpoint classification mismatch."
    )

    require(
        finding["relationshipAfter"] == after,
        "Upper endpoint classification mismatch."
    )

    if before == after:

        expected_status = "NO_ENDPOINT_TRANSITION"

    elif width <= MIN_REFINEMENT_RESOLUTION:

        expected_status = "RESOLUTION_REACHED"

    elif depth >= MAX_REFINEMENT_DEPTH:

        expected_status = "DEPTH_LIMIT_REACHED"

    else:

        raise AssertionError(
            "Refinement terminated prematurely."
        )

    require(
        finding["investigationStatus"]
        == expected_status,
        "Incorrect refinement termination status."
    )

    return True


# ============================================================
# END BLOCK 03
# ============================================================
# ============================================================
# BLOCK 04
# JavaScript Evidence Loading and Cross-Engine Comparison
# ============================================================

def load_engine_evidence():

    require(
        ENGINE_EVIDENCE_FILE.is_file(),
        "JavaScript engine evidence file is missing."
    )

    with ENGINE_EVIDENCE_FILE.open(
        "r", encoding="utf-8"
    ) as source:

        evidence = json.load(source)

    require(
        evidence.get("engineVersion") == VERSION,
        "JavaScript engine version mismatch."
    )

    require(
        evidence.get("engine") == "JAVASCRIPT",
        "Unexpected evidence engine."
    )

    require(
        isinstance(evidence.get("cases"), list)
        and len(evidence["cases"]) > 0,
        "No JavaScript investigation cases found."
    )

    case_ids = [
        case["caseId"]
        for case in evidence["cases"]
    ]

    require(
        len(case_ids) == len(set(case_ids)),
        "Duplicate investigation case identifiers."
    )

    return evidence


def compare_numeric(actual, expected, label):

    require(
        math.isfinite(actual)
        and math.isfinite(expected),
        f"{label}: non-finite numerical value."
    )

    require(
        math.isclose(
            actual,
            expected,
            rel_tol=1e-9,
            abs_tol=1e-12
        ),
        f"{label}: expected {expected}, "
        f"received {actual}."
    )

    return abs(actual - expected)


def compare_pair_registry(engine_pairs, registry):

    require(
        len(engine_pairs) == len(registry),
        "Cross-engine pair count mismatch."
    )

    observed_ids = set()

    maximum_discrepancy = 0.0

    for pair in engine_pairs:

        pair_id = pair["id"]

        require(
            pair_id in registry,
            f"Unknown JavaScript pair: {pair_id}"
        )

        require(
            pair_id not in observed_ids,
            f"Duplicate JavaScript pair: {pair_id}"
        )

        observed_ids.add(pair_id)

        reference = registry[pair_id]

        discrepancy = compare_numeric(
            pair["distance"],
            reference["distance"],
            f"{pair_id} distance"
        )

        compare_numeric(
            pair["criticalRadius"],
            reference["criticalRadius"],
            f"{pair_id} critical radius"
        )

        maximum_discrepancy = max(
            maximum_discrepancy,
            discrepancy
        )

    require(
        observed_ids == set(registry),
        "Incomplete JavaScript pair registry."
    )

    return {
        "comparedPairs": len(observed_ids),
        "maximumDistanceDiscrepancy":
            maximum_discrepancy,
    }


def compare_refinement_findings(
    engine_findings,
    distance,
    lower,
    upper
):

    reference = independent_refinement(
        distance,
        lower,
        upper
    )

    expected = reference["findings"]

    actual = sorted(
        engine_findings,
        key=lambda item: (
            item["fromRadius"],
            item["toRadius"]
        )
    )

    require(
        len(actual) == len(expected),
        "Cross-engine refinement count mismatch."
    )

    for observed, predicted in zip(
        actual, expected
    ):

        verify_refinement_geometry(
            observed,
            distance,
            lower,
            upper
        )

        for field in (
            "fromRadius",
            "toRadius",
            "intervalWidth"
        ):

            compare_numeric(
                observed[field],
                predicted[field],
                field
            )

        for field in (
            "relationshipBefore",
            "relationshipAfter",
            "refinementDepth",
            "investigationStatus"
        ):

            require(
                observed[field] == predicted[field],
                f"Refinement mismatch: {field}"
            )

    return {
        "comparedFindings": len(actual),
        "independentEvaluations":
            reference["evaluations"],
        "criticalRadius":
            reference["criticalRadius"],
        "originalIntervalWidth":
            reference["originalIntervalWidth"],
        "comparisonStatus": "MATCH",
    }


# ============================================================
# END BLOCK 04
# ============================================================
# ============================================================
# BLOCK 05
# Independent Analytical and Transition Verification Tests
# ============================================================

BASELINE_PARAMETERS = {
    "count": 10,
    "scale": 0.5,
    "angle": 180,
    "rotation": 0,
    "growth": 1,
    "radiusStart": 0.1,
    "radiusEnd": 0.5,
    "radiusStep": 0.01,
}


def test_analytical_threshold():

    registry = independent_pair_registry(
        BASELINE_PARAMETERS
    )

    pair = registry["CG-P-000-001"]

    compare_numeric(
        pair["distance"],
        0.5,
        "Analytical distance"
    )

    compare_numeric(
        pair["criticalRadius"],
        0.25,
        "Analytical threshold"
    )

    require(
        len(registry) == 45,
        "Incorrect baseline pair count."
    )

    return {
        "pairCount": len(registry),
        "targetPair": pair["pairId"],
        "distance": pair["distance"],
        "criticalRadius": pair["criticalRadius"],
        "equation": "r = d / 2",
    }


def test_transition_accuracy():

    registry = independent_pair_registry(
        BASELINE_PARAMETERS
    )

    samples = independent_sample_radii(
        BASELINE_PARAMETERS
    )

    transitions = independent_transitions(
        registry,
        samples
    )

    require(
        len(samples) == 41,
        "Incorrect sample count."
    )

    require(
        len(transitions) == 19,
        "Incorrect baseline transition count."
    )

    affected_pairs = {
        item["pairId"]
        for item in transitions.values()
    }

    require(
        len(affected_pairs) == 18,
        "Incorrect affected pair count."
    )

    target = "CG-P-000-001"

    first = transitions[(target, 0.24, 0.25)]
    second = transitions[(target, 0.25, 0.26)]

    require(
        first["relationshipBefore"] == "Separation"
        and first["relationshipAfter"]
        == "External Tangency",
        "Incorrect separation-to-tangency transition."
    )

    require(
        second["relationshipBefore"]
        == "External Tangency"
        and second["relationshipAfter"]
        == "Intersection",
        "Incorrect tangency-to-intersection transition."
    )

    return {
        "sampleCount": len(samples),
        "totalTransitions": len(transitions),
        "distinctAffectedPairs": len(affected_pairs),
        "targetTransitions": [first, second],
    }


def test_refinement_accuracy():

    distance = 0.5

    lower = 0.24
    upper = 0.26

    result = independent_refinement(
        distance,
        lower,
        upper
    )

    findings = result["findings"]

    require(
        len(findings) == 2,
        "Expected two transition branches."
    )

    for finding in findings:

        verify_refinement_geometry(
            finding,
            distance,
            lower,
            upper
        )

    require(
        findings[0]["relationshipBefore"]
        == "Separation"
        and findings[0]["relationshipAfter"]
        == "External Tangency",
        "First refinement branch is incorrect."
    )

    require(
        findings[1]["relationshipBefore"]
        == "External Tangency"
        and findings[1]["relationshipAfter"]
        == "Intersection",
        "Second refinement branch is incorrect."
    )

    return result


def test_interval_convergence():

    lower = 0.24
    upper = 0.26

    result = independent_refinement(
        0.5,
        lower,
        upper
    )

    original_width = upper - lower

    for finding in result["findings"]:

        depth = finding["refinementDepth"]

        expected_width = (
            original_width / (2 ** depth)
        )

        compare_numeric(
            finding["intervalWidth"],
            expected_width,
            "Convergence width"
        )

        require(
            finding["intervalWidth"]
            < original_width,
            "Refinement failed to narrow interval."
        )

    return {
        "originalWidth": original_width,
        "finalWidths": [
            item["intervalWidth"]
            for item in result["findings"]
        ],
        "convergenceEquation":
            "width_n = width_0 / 2^n",
        "findings": result["findings"],
    }


# ============================================================
# END BLOCK 05
# ============================================================
# ============================================================
# BLOCK 06
# Refinement Limits, Resolution and Numerical Tolerance
# ============================================================

def test_maximum_refinement_depth():

    result = independent_refinement(
        0.5,
        0.20,
        0.30
    )

    findings = result["findings"]

    require(
        len(findings) > 0,
        "No refinement findings produced."
    )

    for finding in findings:

        verify_refinement_geometry(
            finding,
            0.5,
            0.20,
            0.30
        )

        require(
            finding["refinementDepth"]
            == MAX_REFINEMENT_DEPTH,
            "Incorrect maximum refinement depth."
        )

        require(
            finding["investigationStatus"]
            == "DEPTH_LIMIT_REACHED",
            "Incorrect depth-limit termination."
        )

    return {
        "maximumAllowedDepth":
            MAX_REFINEMENT_DEPTH,
        "maximumObservedDepth": max(
            item["refinementDepth"]
            for item in findings
        ),
        "findings": findings,
    }


def test_minimum_resolution():

    lower = 0.2499998
    upper = 0.2500002

    result = independent_refinement(
        0.5,
        lower,
        upper
    )

    findings = result["findings"]

    require(
        len(findings) == 1,
        "Unexpected resolution finding count."
    )

    finding = findings[0]

    verify_refinement_geometry(
        finding,
        0.5,
        lower,
        upper
    )

    require(
        finding["investigationStatus"]
        == "RESOLUTION_REACHED",
        "Minimum resolution was not recognized."
    )

    require(
        finding["refinementDepth"] == 0,
        "Unnecessary refinement was performed."
    )

    require(
        result["evaluations"] == 2,
        "Unexpected resolution evaluation count."
    )

    return {
        "minimumResolution":
            MIN_REFINEMENT_RESOLUTION,
        "observedWidth":
            finding["intervalWidth"],
        "evaluations": result["evaluations"],
        "finding": finding,
    }


def test_unresolved_transitions():

    result = independent_refinement(
        0.5,
        0.10,
        0.40
    )

    unresolved = [
        finding
        for finding in result["findings"]
        if finding["investigationStatus"]
        == "DEPTH_LIMIT_REACHED"
    ]

    require(
        len(unresolved) > 0,
        "Expected unresolved transitions."
    )

    for finding in unresolved:

        require(
            finding["intervalWidth"]
            > MIN_REFINEMENT_RESOLUTION,
            "Resolved interval marked unresolved."
        )

    no_transition = independent_refinement(
        0.5,
        0.10,
        0.20
    )

    require(
        len(no_transition["findings"]) == 1,
        "Incorrect no-transition finding count."
    )

    require(
        no_transition["findings"][0]
        ["investigationStatus"]
        == "NO_ENDPOINT_TRANSITION",
        "Incorrect no-transition classification."
    )

    return {
        "unresolvedCount": len(unresolved),
        "unresolvedFindings": unresolved,
        "noTransitionEvidence":
            no_transition["findings"],
    }


def test_numerical_tolerance():

    distance = 0.5

    cases = [
        (0.25 - 1e-8, "Separation"),
        (0.25 - 1e-10, "External Tangency"),
        (0.25, "External Tangency"),
        (0.25 + 1e-10, "External Tangency"),
        (0.25 + 1e-8, "Intersection"),
    ]

    observations = []

    for radius, expected in cases:

        actual = independent_relationship(
            distance,
            radius
        )

        require(
            actual == expected,
            f"Tolerance classification failed "
            f"at radius {radius}."
        )

        observations.append({
            "radius": radius,
            "expected": expected,
            "actual": actual,
            "signedGap": distance - 2 * radius,
        })

    require(
        independent_relationship(0, 0.25)
        == "Coincident",
        "Coincident geometry classification failed."
    )

    return {
        "epsilon": EPSILON,
        "criticalRadius": 0.25,
        "observations": observations,
        "coincidentGeometryVerified": True,
    }


# ============================================================
# END BLOCK 06
# ============================================================
# ============================================================
# BLOCK 07
# Cross-Engine Investigation and Budget Compliance
# ============================================================

def test_investigation_budget():

    evidence = load_engine_evidence()

    observations = []

    for case in evidence["cases"]:

        result = case["result"]

        performance = result["performance"]
        follow_up = result["followUp"]

        used = performance["totalBudgetedEvaluations"]
        remaining = performance["remainingEvaluationBudget"]
        initial = performance["initialPairEvaluations"]

        require(
            type(used) is int
            and type(remaining) is int
            and type(initial) is int,
            "Invalid evaluation accounting."
        )

        require(
            0 <= initial <= used
            <= MAX_PAIR_EVALUATIONS,
            "Computational budget exceeded."
        )

        require(
            remaining >= 0,
            "Negative remaining budget."
        )

        require(
            used + remaining == MAX_PAIR_EVALUATIONS,
            "Evaluation budget accounting mismatch."
        )

        attempted = follow_up["attemptedInvestigations"]
        completed = follow_up["completedInvestigations"]
        deferred = follow_up["deferredInvestigations"]
        queued = follow_up["queuedInvestigations"]

        require(
            0 <= attempted
            <= MAX_FOLLOW_UP_INVESTIGATIONS,
            "Follow-up investigation limit exceeded."
        )

        require(
            completed == len(follow_up["completed"]),
            "Completed investigation count mismatch."
        )

        require(
            deferred == len(follow_up["deferred"]),
            "Deferred investigation count mismatch."
        )

        require(
            completed == attempted,
            "Attempted investigation count mismatch."
        )

        require(
            completed + deferred == queued,
            "Investigation queue accounting mismatch."
        )

        require(
            follow_up["queueExhausted"]
            == (deferred == 0),
            "Incorrect queue completion status."
        )

        require(
            follow_up["evaluationsUsed"] == used,
            "Follow-up evaluation accounting mismatch."
        )

        require(
            follow_up["evaluationsRemaining"]
            == remaining,
            "Remaining evaluation accounting mismatch."
        )

        observations.append({
            "caseId": case["caseId"],
            "initialEvaluations": initial,
            "totalEvaluations": used,
            "remainingEvaluations": remaining,
            "attemptedInvestigations": attempted,
            "completedInvestigations": completed,
            "deferredInvestigations": deferred,
            "queuedInvestigations": queued,
        })

    return {
        "maximumPairEvaluations":
            MAX_PAIR_EVALUATIONS,
        "maximumFollowUpInvestigations":
            MAX_FOLLOW_UP_INVESTIGATIONS,
        "verifiedCases": len(observations),
        "observations": observations,
    }


def test_cross_engine_comparison():

    evidence = load_engine_evidence()

    observations = []

    total_pairs = 0
    total_transitions = 0
    total_findings = 0

    for case in evidence["cases"]:

        result = case["result"]
        parameters = result["parameters"]

        registry = independent_pair_registry(
            parameters
        )

        pair_comparison = compare_pair_registry(
            result["pairs"],
            registry
        )

        samples = independent_sample_radii(
            parameters
        )

        engine_samples = [
            item["radius"]
            for item in result["sweep"]["configurations"]
        ]

        require(
            len(engine_samples) == len(samples),
            "Cross-engine sample count mismatch."
        )

        for actual, expected in zip(
            engine_samples, samples
        ):

            compare_numeric(
                actual,
                expected,
                "Sample radius"
            )

        transitions = independent_transitions(
            registry,
            samples
        )

        observed_transitions = {}

        for interval in result["sweep"]["transitionIntervals"]:

            for transition in interval["transitions"]:

                key = (
                    transition["pairId"],
                    transition["fromRadius"],
                    transition["toRadius"]
                )

                require(
                    key not in observed_transitions,
                    "Duplicate engine transition."
                )

                observed_transitions[key] = transition

        require(
            set(observed_transitions)
            == set(transitions),
            "Cross-engine transition registry mismatch."
        )

        for key, expected in transitions.items():

            actual = observed_transitions[key]

            for field in (
                "relationshipBefore",
                "relationshipAfter"
            ):

                require(
                    actual[field] == expected[field],
                    f"Transition mismatch: {field}"
                )

        compared_findings = 0

        for investigation in result["followUp"]["completed"]:

            if investigation.get("investigationStatus") \
                    != "REFINEMENT_EXECUTED":

                continue

            findings = investigation["findings"]

            require(
                len(findings) > 0,
                "Empty refinement investigation."
            )

            pair_id = investigation["pairId"]

            require(
                pair_id in registry,
                "Unknown refinement pair."
            )

            candidates = [
                transition
                for transition in transitions.values()
                if transition["pairId"] == pair_id
                and (
                    transition["relationshipBefore"]
                    + " -> "
                    + transition["relationshipAfter"]
                ) == investigation["transitionType"]
            ]

            # Match by original interval containment.
            # This avoids relying on transition label formatting.

            if not candidates:

                candidates = [
                    transition
                    for transition in transitions.values()
                    if transition["pairId"] == pair_id
                ]

            candidates = [
                transition
                for transition in candidates
                if all(
                    transition["fromRadius"]
                    <= finding["fromRadius"]
                    < finding["toRadius"]
                    <= transition["toRadius"]
                    for finding in findings
                )
            ]

            require(
                len(candidates) == 1,
                "Unable to identify original "
                "refinement interval uniquely."
            )

            original = candidates[0]

            comparison = compare_refinement_findings(
                findings,
                registry[pair_id]["distance"],
                original["fromRadius"],
                original["toRadius"]
            )

            compared_findings += (
                comparison["comparedFindings"]
            )

        total_pairs += len(registry)
        total_transitions += len(transitions)
        total_findings += compared_findings

        observations.append({
            "caseId": case["caseId"],
            "pairComparison": pair_comparison,
            "comparedTransitions": len(transitions),
            "comparedRefinementFindings":
                compared_findings,
        })

    require(
        total_findings > 0,
        "No actual JavaScript refinement findings verified."
    )

    return {
        "verifiedCases": len(observations),
        "totalComparedPairs": total_pairs,
        "totalComparedTransitions": total_transitions,
        "totalComparedRefinementFindings": total_findings,
        "observations": observations,
        "comparisonStatus": "MATCH",
    }


# ============================================================
# END BLOCK 07
# ============================================================
# ============================================================
# BLOCK 08
# Verification Execution and Scientific Reporting
# ============================================================

VERIFICATION_TESTS = (
    (
        "ADI2-R01",
        "Independent analytical threshold",
        test_analytical_threshold,
    ),
    (
        "ADI2-R02",
        "Independent transition accuracy",
        test_transition_accuracy,
    ),
    (
        "ADI2-R03",
        "Independent refinement accuracy",
        test_refinement_accuracy,
    ),
    (
        "ADI2-R04",
        "Mathematical interval convergence",
        test_interval_convergence,
    ),
    (
        "ADI2-R05",
        "Maximum refinement depth enforcement",
        test_maximum_refinement_depth,
    ),
    (
        "ADI2-R06",
        "Minimum resolution enforcement",
        test_minimum_resolution,
    ),
    (
        "ADI2-R07",
        "Investigation budget compliance",
        test_investigation_budget,
    ),
    (
        "ADI2-R08",
        "Unresolved transition identification",
        test_unresolved_transitions,
    ),
    (
        "ADI2-R09",
        "Numerical tolerance consistency",
        test_numerical_tolerance,
    ),
    (
        "ADI2-R10",
        "JavaScript and Python comparison",
        test_cross_engine_comparison,
    ),
)


def create_verification_report(
    started_at,
    elapsed_ms
):

    passed = sum(
        result["status"] == "PASS"
        for result in TEST_RESULTS
    )

    failed = sum(
        result["status"] == "FAIL"
        for result in TEST_RESULTS
    )

    total = len(TEST_RESULTS)

    verified = (
        total == len(VERIFICATION_TESTS)
        and failed == 0
        and passed == total
    )

    return {
        "platform": "CipherGrid",
        "module": MODULE,
        "version": VERSION,
        "protocol": PROTOCOL,
        "verificationType":
            "INDEPENDENT_ADAPTIVE_REFINEMENT",

        "startedAt": started_at,
        "completedAt": utc_timestamp(),

        "environment": {
            "engine": "PYTHON",
            "pythonVersion": platform.python_version(),
            "implementation":
                platform.python_implementation(),
            "operatingSystem": platform.system(),
            "architecture": platform.machine(),
        },

        "computationalLimits": {
            "epsilon": EPSILON,
            "maximumRefinementDepth":
                MAX_REFINEMENT_DEPTH,
            "minimumRefinementResolution":
                MIN_REFINEMENT_RESOLUTION,
            "maximumPairEvaluations":
                MAX_PAIR_EVALUATIONS,
            "maximumFollowUpInvestigations":
                MAX_FOLLOW_UP_INVESTIGATIONS,
        },

        "summary": {
            "totalTests": total,
            "passed": passed,
            "failed": failed,
            "executionMs": elapsed_ms,
            "status": "PASS" if verified else "FAIL",
        },

        "scientificVerification": {
            "status": (
                "NUMERICALLY_VERIFIED"
                if verified else "FAILED"
            ),
            "independentVerification": verified,
            "verificationScope":
                "Selected adaptive refinement cases",
            "fullEngineVerification": False,
            "symbolicVerification": False,
            "formalProof": False,
            "physicalValidation": False,
            "noveltyEstablished": False,
        },

        "scientificBoundaries": [
            "Verification applies to selected cases.",
            "Geometry uses uniform-radius circles.",
            "Numerical tolerance conventions are shared.",
            "Depth-limited intervals remain unresolved.",
            "Numerical agreement is not formal proof.",
            "Budget accounting is not a complete execution audit.",
            "Physical behavior has not been validated.",
            "Scientific novelty has not been established.",
        ],

        "evidenceFile": str(ENGINE_EVIDENCE_FILE),

        "tests": TEST_RESULTS.copy(),
    }


def save_verification_report(report):

    with REPORT_FILE.open(
        "w", encoding="utf-8"
    ) as destination:

        json.dump(
            report,
            destination,
            indent=2,
            allow_nan=False
        )

        destination.write("\n")


def run_verification():

    TEST_RESULTS.clear()

    started_at = utc_timestamp()
    started = time.perf_counter()

    print("=" * 64)
    print("CIPHERGRID INDEPENDENT REFINEMENT VERIFICATION")
    print(f"Module: {MODULE}")
    print(f"Version: {VERSION}")
    print(f"Protocol: {PROTOCOL}")
    print(f"Python: {platform.python_version()}")
    print("=" * 64)

    for test_id, description, function in VERIFICATION_TESTS:

        result = record_test(
            test_id,
            description,
            function
        )

        if result["status"] == "FAIL":

            print(
                f"  Error: {result['error']}"
            )

    elapsed_ms = (
        time.perf_counter() - started
    ) * 1000

    report = create_verification_report(
        started_at,
        elapsed_ms
    )

    save_verification_report(report)

    summary = report["summary"]

    print("=" * 64)
    print(f"Total tests: {summary['totalTests']}")
    print(f"Passed: {summary['passed']}")
    print(f"Failed: {summary['failed']}")
    print(f"Execution: {elapsed_ms:.3f} ms")
    print(f"Overall status: {summary['status']}")

    print(
        "Scientific status: "
        + report["scientificVerification"]["status"]
    )

    print(f"Report saved: {REPORT_FILE}")
    print("=" * 64)

    return report


def main():

    try:

        report = run_verification()

        return (
            0
            if report["summary"]["status"] == "PASS"
            else 1
        )

    except Exception as error:

        print(
            f"Verification execution error: {error}",
            file=sys.stderr
        )

        return 1


if __name__ == "__main__":

    sys.exit(main())


# ============================================================
# END BLOCK 08
# END CIPHERGRID INDEPENDENT REFINEMENT VERIFIER
# ============================================================