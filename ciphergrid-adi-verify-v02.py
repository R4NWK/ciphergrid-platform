"""
CipherGrid Independent Scientific Verification
Module: CG-ADI
Version: 0.2.0
Protocol: CG-SVP-02

BLOCK 01
Independent Mathematical Foundations
"""

import math
import json
import time
import sys

from itertools import combinations
from datetime import datetime, timezone

VERSION = "0.2.0"
MODULE = "CG-ADI"
PROTOCOL = "CG-SVP-02"
EPSILON = 1e-9

RELATIONSHIPS = (
    "Coincident",
    "Intersection",
    "External Tangency",
    "Internal Tangency",
    "Containment",
    "Separation",
)

BASELINE = {
    "count": 10,
    "scale": 0.5,
    "angle": 180.0,
    "rotation": 0.0,
    "growth": 1.0,
    "radiusStart": 0.1,
    "radiusEnd": 0.5,
    "radiusStep": 0.01,
}


def tolerance(*values):
    return EPSILON * max(
        1.0,
        *(abs(value) for value in values)
    )


def classify_relationship(distance, radius_a, radius_b):

    values = (distance, radius_a, radius_b)

    if not all(math.isfinite(v) for v in values):
        raise ValueError("Non-finite mathematical input.")

    if distance < 0 or radius_a <= 0 or radius_b <= 0:
        raise ValueError("Invalid circle dimensions.")

    tol = tolerance(*values)

    outer = radius_a + radius_b
    inner = abs(radius_a - radius_b)

    if distance <= tol and inner <= tol:
        return "Coincident"

    if distance > outer + tol:
        return "Separation"

    if abs(distance - outer) <= tol:
        return "External Tangency"

    if inner > tol and abs(distance - inner) <= tol:
        return "Internal Tangency"

    if distance < inner - tol:
        return "Containment"

    return "Intersection"


# END OF BLOCK 01
# BLOCK 02
# Independent Geometry and Distance Calculations


def generate_geometry(parameters):

    objects = []

    for index in range(parameters["count"]):

        radial_distance = (
            parameters["scale"]
            * index ** (parameters["growth"] / 2)
        )

        theta = math.radians(
            index * parameters["angle"]
            + parameters["rotation"]
        )

        position = complex(
            radial_distance * math.cos(theta),
            radial_distance * math.sin(theta)
        )

        objects.append({
            "id": f"G03-O-{index:03d}",
            "index": index,
            "position": position,
            "radialDistance": radial_distance,
            "angle": theta,
        })

    return objects


def independent_distance(object_a, object_b):

    return abs(
        object_b["position"]
        - object_a["position"]
    )


def analytical_distance(object_a, object_b):

    a = object_a["radialDistance"]
    b = object_b["radialDistance"]

    theta = (
        object_b["angle"]
        - object_a["angle"]
    )

    squared_distance = (
        (a - b) ** 2
        + 4 * a * b * math.sin(theta / 2) ** 2
    )

    return math.sqrt(squared_distance)


def generate_pair_registry(objects):

    pairs = []

    for object_a, object_b in combinations(objects, 2):

        distance = independent_distance(
            object_a,
            object_b
        )

        analytical = analytical_distance(
            object_a,
            object_b
        )

        discrepancy = abs(distance - analytical)

        allowed = tolerance(distance, analytical)

        if discrepancy > allowed:

            raise AssertionError(
                "Independent distance disagreement."
            )

        index_a = object_a["index"]
        index_b = object_b["index"]

        pairs.append({
            "id": f"CG-P-{index_a:03d}-{index_b:03d}",
            "objectA": object_a["id"],
            "objectB": object_b["id"],
            "indexA": index_a,
            "indexB": index_b,
            "distance": distance,
            "analyticalDistance": analytical,
            "criticalRadius": distance / 2,
            "discrepancy": discrepancy,
            "passed": discrepancy <= allowed,
        })

    expected = math.comb(len(objects), 2)

    if len(pairs) != expected:

        raise AssertionError(
            "Independent pair registry failure."
        )

    if len({pair["id"] for pair in pairs}) != expected:

        raise AssertionError(
            "Duplicate pair identifiers detected."
        )

    return pairs


# END OF BLOCK 02
# BLOCK 03
# Radius Sweep and Individual Pair Tracking


def generate_sample_radii(parameters):

    start = parameters["radiusStart"]
    end = parameters["radiusEnd"]
    step = parameters["radiusStep"]

    if not all(math.isfinite(v) for v in (start, end, step)):
        raise ValueError("Invalid radius parameters.")

    if start <= 0 or end < start or step <= 0:
        raise ValueError("Invalid radius sweep.")

    count = math.floor(
        (end - start) / step + EPSILON
    ) + 1

    return [
        float(format(start + index * step, ".15g"))
        for index in range(count)
    ]


def evaluate_configuration(pairs, radius):

    counts = {
        name: 0 for name in RELATIONSHIPS
    }

    states = {}

    for pair in pairs:

        relationship = classify_relationship(
            pair["distance"],
            radius,
            radius
        )

        counts[relationship] += 1

        states[pair["id"]] = relationship

    if sum(counts.values()) != len(pairs):

        raise AssertionError(
            "Relationship count integrity failure."
        )

    return {
        "radius": radius,
        "pairCount": len(pairs),
        "relationshipCounts": counts,
        "pairStates": states,
    }


def detect_pair_transitions(previous, current):

    transitions = []

    if previous["pairStates"].keys() != current["pairStates"].keys():

        raise AssertionError(
            "Pair registry mismatch."
        )

    for pair_id, old_state in previous["pairStates"].items():

        new_state = current["pairStates"][pair_id]

        if old_state != new_state:

            transitions.append({
                "pairId": pair_id,
                "fromRadius": previous["radius"],
                "toRadius": current["radius"],
                "relationshipBefore": old_state,
                "relationshipAfter": new_state,
                "transitionType": (
                    f"{old_state} -> {new_state}"
                ),
            })

    return transitions


def run_radius_sweep(pairs, parameters):

    radii = generate_sample_radii(parameters)

    configurations = []
    transitions = []

    previous = None

    for index, radius in enumerate(radii):

        current = evaluate_configuration(
            pairs,
            radius
        )

        configurations.append({
            "index": index,
            "radius": radius,
            "pairCount": current["pairCount"],
            "relationshipCounts":
                current["relationshipCounts"],
        })

        if previous is not None:

            transitions.extend(
                detect_pair_transitions(
                    previous,
                    current
                )
            )

        previous = current

    affected_pairs = {
        event["pairId"]
        for event in transitions
    }

    return {
        "configurations": configurations,
        "transitions": transitions,
        "evaluatedConfigurations": len(configurations),
        "initialPairEvaluations":
            len(configurations) * len(pairs),
        "totalTransitions": len(transitions),
        "distinctAffectedPairs": len(affected_pairs),
        "firstSampleRadius": radii[0],
        "lastSampleRadius": radii[-1],
    }


# END OF BLOCK 03
# BLOCK 04
# Independent Analytical Threshold Verification


def verify_analytical_thresholds(
    pairs,
    sweep,
    parameters
):

    thresholds = []

    radii = [
        configuration["radius"]
        for configuration in sweep["configurations"]
    ]

    for pair in pairs:

        distance = pair["distance"]

        if distance <= tolerance(distance):
            continue

        critical_radius = distance / 2

        if not (
            parameters["radiusStart"]
            <= critical_radius
            <= parameters["radiusEnd"]
        ):
            continue

        sampled = any(
            classify_relationship(
                distance,
                radius,
                radius
            ) == "External Tangency"
            for radius in radii
        )

        if sampled:
            coverage = "SAMPLED"

        elif critical_radius > radii[-1]:
            coverage = "BEYOND_LAST_SAMPLE"

        else:
            coverage = "BETWEEN_SAMPLES"

        offset = max(
            0.000001,
            tolerance(
                critical_radius,
                distance
            ) * 10
        )

        before_radius = critical_radius - offset
        after_radius = critical_radius + offset

        if before_radius <= 0:
            raise AssertionError(
                "Invalid threshold probe radius."
            )

        observations = [

            classify_relationship(
                distance,
                before_radius,
                before_radius
            ),

            classify_relationship(
                distance,
                critical_radius,
                critical_radius
            ),

            classify_relationship(
                distance,
                after_radius,
                after_radius
            )
        ]

        expected = [
            "Separation",
            "External Tangency",
            "Intersection"
        ]

        thresholds.append({

            "pairId": pair["id"],

            "distance": distance,

            "radius": critical_radius,

            "equation": "r = d / 2",

            "sampled": sampled,

            "coverage": coverage,

            "observations": observations,

            "probePassed":
                observations == expected
        })

    thresholds.sort(
        key=lambda item: item["radius"]
    )

    groups = []

    for threshold in thresholds:

        radius = threshold["radius"]

        if (
            groups
            and abs(groups[-1]["radius"] - radius)
            <= tolerance(groups[-1]["radius"], radius)
        ):

            groups[-1]["pairs"].append(
                threshold["pairId"]
            )

            groups[-1]["affectedPairs"] += 1

        else:

            groups.append({

                "radius": radius,

                "affectedPairs": 1,

                "pairs": [threshold["pairId"]]
            })

    maximum_affected = max(
        (
            group["affectedPairs"]
            for group in groups
        ),
        default=0
    )

    return {

        "thresholds": thresholds,

        "totalThresholdPairs": len(thresholds),

        "sampledThresholdPairs": sum(
            item["coverage"] == "SAMPLED"
            for item in thresholds
        ),

        "betweenSampleThresholdPairs": sum(
            item["coverage"] == "BETWEEN_SAMPLES"
            for item in thresholds
        ),

        "beyondLastSampleThresholdPairs": sum(
            item["coverage"] == "BEYOND_LAST_SAMPLE"
            for item in thresholds
        ),

        "confirmedThresholds": sum(
            item["probePassed"]
            for item in thresholds
        ),

        "failedThresholds": sum(
            not item["probePassed"]
            for item in thresholds
        ),

        "distinctThresholdGroups": len(groups),

        "maximumAffectedPairs": maximum_affected,

        "groups": groups,

        "groupingMethod": "NUMERICAL_TOLERANCE",

        "exactEqualityProven": False
    }


# END OF BLOCK 04
# BLOCK 05
# Uniform Scaling and Angular Reflection Verification


def verify_uniform_scaling(parameters):

    factor = 2.0

    scaled = dict(parameters)

    for key in (
        "scale",
        "radiusStart",
        "radiusEnd",
        "radiusStep"
    ):
        scaled[key] *= factor

    original_pairs = generate_pair_registry(
        generate_geometry(parameters)
    )

    scaled_pairs = generate_pair_registry(
        generate_geometry(scaled)
    )

    discrepancies = []

    for original, transformed in zip(
        original_pairs,
        scaled_pairs
    ):

        if original["id"] != transformed["id"]:
            raise AssertionError(
                "Scaling pair identity mismatch."
            )

        expected = original["distance"] * factor

        actual = transformed["distance"]

        discrepancies.append(
            abs(expected - actual)
        )

        if abs(expected - actual) > tolerance(
            expected,
            actual
        ):
            raise AssertionError(
                "Distance scaling verification failed."
            )

        expected_radius = (
            original["criticalRadius"] * factor
        )

        actual_radius = transformed["criticalRadius"]

        if abs(
            expected_radius - actual_radius
        ) > tolerance(expected_radius, actual_radius):

            raise AssertionError(
                "Threshold scaling verification failed."
            )

    original_sweep = run_radius_sweep(
        original_pairs,
        parameters
    )

    scaled_sweep = run_radius_sweep(
        scaled_pairs,
        scaled
    )

    original_counts = [
        item["relationshipCounts"]
        for item in original_sweep["configurations"]
    ]

    scaled_counts = [
        item["relationshipCounts"]
        for item in scaled_sweep["configurations"]
    ]

    preserved = original_counts == scaled_counts

    if not preserved:
        raise AssertionError(
            "Scaling relationship counts changed."
        )

    return {
        "scalingFactor": factor,
        "correspondingPairs": len(original_pairs),
        "correspondingConfigurations":
            len(original_counts),
        "maximumDistanceDiscrepancy":
            max(discrepancies, default=0),
        "relationshipCountsPreserved": preserved,
        "thresholdsScaledProportionally": True,
        "scope": "TESTED_PARAMETERS",
        "passed": True,
    }


def verify_angular_reflection(parameters):

    parameters_a = dict(parameters)
    parameters_b = dict(parameters)

    parameters_a["angle"] = 179.0
    parameters_b["angle"] = 181.0

    pairs_a = generate_pair_registry(
        generate_geometry(parameters_a)
    )

    pairs_b = generate_pair_registry(
        generate_geometry(parameters_b)
    )

    discrepancies = []

    for pair_a, pair_b in zip(pairs_a, pairs_b):

        if pair_a["id"] != pair_b["id"]:
            raise AssertionError(
                "Reflection pair identity mismatch."
            )

        distance_a = pair_a["distance"]
        distance_b = pair_b["distance"]

        discrepancy = abs(
            distance_a - distance_b
        )

        discrepancies.append(discrepancy)

        if discrepancy > tolerance(
            distance_a,
            distance_b
        ):
            raise AssertionError(
                "Angular reflection verification failed."
            )

    sweep_a = run_radius_sweep(
        pairs_a,
        parameters_a
    )

    sweep_b = run_radius_sweep(
        pairs_b,
        parameters_b
    )

    counts_a = [
        item["relationshipCounts"]
        for item in sweep_a["configurations"]
    ]

    counts_b = [
        item["relationshipCounts"]
        for item in sweep_b["configurations"]
    ]

    if counts_a != counts_b:
        raise AssertionError(
            "Reflection relationship counts changed."
        )

    thresholds_a = verify_analytical_thresholds(
        pairs_a,
        sweep_a,
        parameters_a
    )

    thresholds_b = verify_analytical_thresholds(
        pairs_b,
        sweep_b,
        parameters_b
    )

    threshold_count_a = (
        thresholds_a["totalThresholdPairs"]
    )

    threshold_count_b = (
        thresholds_b["totalThresholdPairs"]
    )

    if threshold_count_a != threshold_count_b:
        raise AssertionError(
            "Reflection threshold counts changed."
        )

    return {
        "angleA": 179.0,
        "angleB": 181.0,
        "correspondingPairs": len(pairs_a),
        "maximumDiscrepancy":
            max(discrepancies, default=0),
        "thresholdPairsA": threshold_count_a,
        "thresholdPairsB": threshold_count_b,
        "relationshipCountsPreserved": True,
        "reflectionConsistency": True,
        "exactSymbolicProof": False,
        "passed": True,
    }


# END OF BLOCK 05
# BLOCK 06
# Browser Evidence Comparison

BROWSER_REPORT_TIMESTAMP = (
    "2026-12-19T16:30:13.680Z"
)

BROWSER_EVIDENCE = {
    "uniquePairs": 45,
    "configurations": 41,
    "initialPairEvaluations": 1845,
    "initialIntersections": 2,
    "initialSeparations": 43,
    "finalIntersections": 18,
    "finalTangencies": 2,
    "finalSeparations": 25,
    "totalTransitions": 19,
    "distinctAffectedPairs": 18,
    "analyticalThresholds": 18,
    "sampledThresholds": 3,
    "betweenSampleThresholds": 15,
    "confirmedThresholds": 18,
    "distinctThresholdGroups": 16,
    "scalingFactor": 2.0,
    "scalingPreserved": True,
    "thresholdScalingPreserved": True,
    "reflectionThresholdsA": 17,
    "reflectionThresholdsB": 17,
    "reflectionConsistency": True,
}


def compare_browser_evidence(
    pairs,
    sweep,
    thresholds,
    scaling,
    reflection
):

    first = sweep["configurations"][0]
    last = sweep["configurations"][-1]

    first_counts = first["relationshipCounts"]
    last_counts = last["relationshipCounts"]

    python_evidence = {

        "uniquePairs": len(pairs),

        "configurations":
            sweep["evaluatedConfigurations"],

        "initialPairEvaluations":
            sweep["initialPairEvaluations"],

        "initialIntersections":
            first_counts["Intersection"],

        "initialSeparations":
            first_counts["Separation"],

        "finalIntersections":
            last_counts["Intersection"],

        "finalTangencies":
            last_counts["External Tangency"],

        "finalSeparations":
            last_counts["Separation"],

        "totalTransitions":
            sweep["totalTransitions"],

        "distinctAffectedPairs":
            sweep["distinctAffectedPairs"],

        "analyticalThresholds":
            thresholds["totalThresholdPairs"],

        "sampledThresholds":
            thresholds["sampledThresholdPairs"],

        "betweenSampleThresholds":
            thresholds["betweenSampleThresholdPairs"],

        "confirmedThresholds":
            thresholds["confirmedThresholds"],

        "distinctThresholdGroups":
            thresholds["distinctThresholdGroups"],

        "scalingFactor":
            scaling["scalingFactor"],

        "scalingPreserved":
            scaling["relationshipCountsPreserved"],

        "thresholdScalingPreserved":
            scaling["thresholdsScaledProportionally"],

        "reflectionThresholdsA":
            reflection["thresholdPairsA"],

        "reflectionThresholdsB":
            reflection["thresholdPairsB"],

        "reflectionConsistency":
            reflection["reflectionConsistency"],
    }

    comparisons = []

    for name, expected in BROWSER_EVIDENCE.items():

        actual = python_evidence[name]

        passed = actual == expected

        comparisons.append({

            "measurement": name,

            "browserValue": expected,

            "pythonValue": actual,

            "passed": passed,

            "status": (
                "PASS" if passed else "FAIL"
            )
        })

    passed_count = sum(
        item["passed"]
        for item in comparisons
    )

    failed_count = (
        len(comparisons) - passed_count
    )

    return {

        "testId": "ADI2-T17",

        "protocol": PROTOCOL,

        "browserReportTimestamp":
            BROWSER_REPORT_TIMESTAMP,

        "browserEngineVersion": "0.2.0",

        "independentEngine": "PYTHON",

        "totalComparisons": len(comparisons),

        "passedComparisons": passed_count,

        "failedComparisons": failed_count,

        "comparisons": comparisons,

        "independentNumericalAgreement":
            failed_count == 0,

        "status": (
            "PASS"
            if failed_count == 0
            else "FAIL"
        ),

        "verificationScope":
            "SELECTED_BROWSER_OBSERVATIONS",

        "formalProof": False,

        "physicalValidation": False,

        "noveltyEstablished": False,
    }


# END OF BLOCK 06
# BLOCK 07
# Scientific Verification Report Generation


def create_verification_report(
    parameters,
    pairs,
    sweep,
    thresholds,
    scaling,
    reflection,
    comparison,
    elapsed_ms
):

    passed = (
        comparison["status"] == "PASS"
    )

    return {

        "platform": "CipherGrid",

        "module": MODULE,

        "verifierVersion": VERSION,

        "protocol": PROTOCOL,

        "testId": "ADI2-T17",

        "reportTimestamp":
            datetime.now(timezone.utc).isoformat(),

        "referenceReportTimestamp":
            BROWSER_REPORT_TIMESTAMP,

        "executionEnvironment": {

            "engine": "PYTHON",

            "pythonVersion": sys.version.split()[0],

            "externalDependencies": [],

            "numericalTolerance": EPSILON,

            "executionTimeMs": elapsed_ms,
        },

        "parameters": dict(parameters),

        "verificationSummary": {

            "totalComparisons":
                comparison["totalComparisons"],

            "passedComparisons":
                comparison["passedComparisons"],

            "failedComparisons":
                comparison["failedComparisons"],

            "status": comparison["status"],

            "independentNumericalAgreement": passed,
        },

        "geometryEvidence": {

            "objects": parameters["count"],

            "uniquePairs": len(pairs),

            "expectedPairs":
                math.comb(parameters["count"], 2),

            "maximumDistanceDiscrepancy": max(
                (
                    pair["discrepancy"]
                    for pair in pairs
                ),
                default=0
            ),

            "distanceMethod":
                "COMPLEX_NUMBER_MODULUS",

            "secondaryDistanceMethod":
                "STABLE_LAW_OF_COSINES",

            "pairRegistry": pairs,
        },

        "sweepEvidence": sweep,

        "thresholdEvidence": thresholds,

        "scalingEvidence": scaling,

        "reflectionEvidence": reflection,

        "browserComparison": comparison,

        "scientificVerification": (

            "NUMERICALLY_VERIFIED"
            if passed
            else "FAILED"
        ),

        "verificationScope":
            "SELECTED_BROWSER_OBSERVATIONS",

        "independentVerification": passed,

        "fullEngineVerification": False,

        "symbolicVerification": False,

        "formalProof": False,

        "physicalValidation": False,

        "noveltyEstablished": False,

        "verificationBoundaries": [

            "Verification applies to tested parameters.",

            "Python does not execute the JavaScript engine.",

            "Reference values originate from the browser report.",

            "Both implementations share the mathematical model.",

            "Numerical agreement is not symbolic proof.",

            "Threshold grouping uses numerical tolerance.",

            "Maximum computational budget remains untested.",

            "Adaptive refinement is not independently verified.",

            "No physical validation is established.",

            "No scientific novelty is established.",
        ],
    }


def serialize_verification_report(report):

    return json.dumps(
        report,
        indent=2,
        ensure_ascii=False,
        allow_nan=False
    )


def save_verification_report(report, filename):

    serialized = serialize_verification_report(
        report
    )

    with open(
        filename,
        "w",
        encoding="utf-8"
    ) as output:

        output.write(serialized)
        output.write("\n")

    return filename


# END OF BLOCK 07
# BLOCK 08
# Independent Verification Execution Controller


def run_independent_verification():

    started = time.perf_counter()

    parameters = dict(BASELINE)

    objects = generate_geometry(parameters)

    pairs = generate_pair_registry(objects)

    sweep = run_radius_sweep(
        pairs,
        parameters
    )

    thresholds = verify_analytical_thresholds(
        pairs,
        sweep,
        parameters
    )

    scaling = verify_uniform_scaling(
        parameters
    )

    reflection = verify_angular_reflection(
        parameters
    )

    comparison = compare_browser_evidence(
        pairs,
        sweep,
        thresholds,
        scaling,
        reflection
    )

    elapsed_ms = (
        time.perf_counter() - started
    ) * 1000

    report = create_verification_report(
        parameters,
        pairs,
        sweep,
        thresholds,
        scaling,
        reflection,
        comparison,
        elapsed_ms
    )

    return report


def main():

    print("=" * 60)
    print("CIPHERGRID INDEPENDENT VERIFICATION")
    print(f"Module: {MODULE}")
    print(f"Version: {VERSION}")
    print(f"Protocol: {PROTOCOL}")
    print("=" * 60)

    try:

        report = run_independent_verification()

        summary = report["verificationSummary"]

        for item in report["browserComparison"]["comparisons"]:

            print(
                f'{item["status"]} | '
                f'{item["measurement"]} | '
                f'Browser: {item["browserValue"]} | '
                f'Python: {item["pythonValue"]}'
            )

        filename = (
            "ciphergrid-adi-verification-report-v02.json"
        )

        saved_file = save_verification_report(
            report,
            filename
        )

        print("-" * 60)

        print(
            f'Total comparisons: '
            f'{summary["totalComparisons"]}'
        )

        print(
            f'Passed: '
            f'{summary["passedComparisons"]}'
        )

        print(
            f'Failed: '
            f'{summary["failedComparisons"]}'
        )

        print(
            f'Verification status: '
            f'{summary["status"]}'
        )

        print(
            f'Scientific verification: '
            f'{report["scientificVerification"]}'
        )

        print(
            f'Execution time: '
            f'{report["executionEnvironment"]["executionTimeMs"]:.3f} ms'
        )

        print(f"Report saved: {saved_file}")

        print(
            "Scope: Selected browser observations."
        )

        print(
            "Formal proof: Not established."
        )

        print(
            "Physical validation: Not established."
        )

        print("=" * 60)

        return (
            0 if summary["status"] == "PASS"
            else 1
        )

    except Exception as error:

        print(
            f"VERIFICATION ERROR: {error}",
            file=sys.stderr
        )

        return 1


if __name__ == "__main__":

    sys.exit(main())


# END OF BLOCK 08
# END OF CG-ADI INDEPENDENT VERIFIER V0.2.0

