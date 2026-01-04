import type { OptimizationRun, OptimizationIteration } from "../types.js";

/**
 * A point in the optimization trajectory.
 */
export interface TrajectoryPoint {
  iteration: number;
  version: number;
  passRate: number;
  passRatePct: number;
  score?: number;
  costUsd: number;
  delta?: number; // Change from previous iteration
}

/**
 * Summary of changes between iterations.
 */
export interface IterationChange {
  fromVersion: number;
  toVersion: number;
  passRateDelta: number;
  changes: string[];
}

/**
 * Full optimization report.
 */
export interface OptimizationReport {
  runId: string;
  suiteId: string;
  summary: {
    startPassRate: number;
    endPassRate: number;
    bestPassRate: number;
    improvement: number;
    iterationsRun: number;
    versionsCreated: number;
    totalCost: number;
    stopReason: string;
  };
  trajectory: TrajectoryPoint[];
  changes: IterationChange[];
  recommendations: string[];
}

/**
 * Generate a full optimization report from a run.
 */
export function generateReport(run: OptimizationRun): OptimizationReport {
  const trajectory = generateTrajectory(run.iterations);
  const changes = generateChanges(run.iterations);
  const recommendations = generateRecommendations(run);

  const bestIteration = run.iterations[run.bestIteration];
  const bestPassRate = bestIteration?.passRate ?? 0;

  return {
    runId: run.id,
    suiteId: run.suiteId,
    summary: {
      startPassRate: run.summary.startPassRate,
      endPassRate: run.summary.endPassRate,
      bestPassRate,
      improvement: run.summary.improvement,
      iterationsRun: run.summary.iterationsRun,
      versionsCreated: run.summary.promptVersionsCreated,
      totalCost: run.totalCostUsd,
      stopReason: formatStopReason(run.stopReason),
    },
    trajectory,
    changes,
    recommendations,
  };
}

/**
 * Generate trajectory points from iterations.
 */
function generateTrajectory(
  iterations: OptimizationIteration[]
): TrajectoryPoint[] {
  return iterations.map((iter, i) => {
    const prev = i > 0 ? iterations[i - 1] : undefined;
    const delta = prev ? (iter.passRate - prev.passRate) * 100 : undefined;

    return {
      iteration: iter.iteration,
      version: iter.promptVersion,
      passRate: iter.passRate,
      passRatePct: iter.passRate * 100,
      score: iter.averageScore,
      costUsd: iter.costUsd,
      delta,
    };
  });
}

/**
 * Generate change summaries between iterations.
 */
function generateChanges(
  iterations: OptimizationIteration[]
): IterationChange[] {
  const changes: IterationChange[] = [];

  for (let i = 1; i < iterations.length; i++) {
    const prev = iterations[i - 1];
    const curr = iterations[i];

    if (!prev || !curr) continue;
    if (!prev.improvement) continue;

    const changeDescriptions: string[] = [];

    for (const change of prev.improvement.systemPromptChanges) {
      changeDescriptions.push(
        `[SYSTEM ${change.type.toUpperCase()}] ${change.rationale}`
      );
    }

    for (const change of prev.improvement.userMessageChanges) {
      changeDescriptions.push(
        `[USER ${change.type.toUpperCase()}] ${change.rationale}`
      );
    }

    if (changeDescriptions.length > 0) {
      changes.push({
        fromVersion: prev.promptVersion,
        toVersion: curr.promptVersion,
        passRateDelta: (curr.passRate - prev.passRate) * 100,
        changes: changeDescriptions,
      });
    }
  }

  return changes;
}

/**
 * Generate recommendations based on the optimization run.
 */
function generateRecommendations(run: OptimizationRun): string[] {
  const recommendations: string[] = [];
  const bestIteration = run.iterations[run.bestIteration];
  const lastIteration = run.iterations[run.iterations.length - 1];

  // Recommend best version
  if (bestIteration) {
    const bestPassRate = (bestIteration.passRate * 100).toFixed(1);
    recommendations.push(
      `Use prompt version ${run.bestPromptVersion} (${bestPassRate}% pass rate)`
    );
  }

  // Warn if final iteration regressed
  if (
    lastIteration &&
    bestIteration &&
    lastIteration.promptVersion !== bestIteration.promptVersion
  ) {
    recommendations.push(
      `Note: The final version (v${lastIteration.promptVersion}) regressed. ` +
        `Recommended version is v${bestIteration.promptVersion}.`
    );
  }

  // Suggest further optimization
  if (run.stopReason === "max_iterations" && run.summary.improvement > 0) {
    recommendations.push(
      "Pass rate was still improving. Consider running with higher --max-iterations."
    );
  }

  // Cost efficiency note
  if (run.totalCostUsd > 0 && run.summary.improvement > 0) {
    const costPerPoint = run.totalCostUsd / run.summary.improvement;
    recommendations.push(
      `Cost efficiency: $${costPerPoint.toFixed(4)} per percentage point improvement`
    );
  }

  // No improvement warning
  if (run.summary.improvement <= 0 && run.iterations.length > 1) {
    recommendations.push(
      "No improvement achieved. Consider revising test cases or grading criteria."
    );
  }

  return recommendations;
}

/**
 * Format stop reason for display.
 */
function formatStopReason(reason: string): string {
  switch (reason) {
    case "perfect_score":
      return "Achieved 100% pass rate";
    case "converged":
      return "Pass rate plateaued";
    case "cost_limit":
      return "Cost limit reached";
    case "max_iterations":
      return "Max iterations reached";
    case "error":
      return "Error occurred";
    default:
      return reason;
  }
}

/**
 * Format report for CLI output.
 */
export function formatReportForCli(report: OptimizationReport): string {
  const lines: string[] = [];

  // Header
  lines.push("═".repeat(60));
  lines.push("OPTIMIZATION REPORT");
  lines.push("═".repeat(60));
  lines.push("");

  // Summary
  lines.push("Summary:");
  lines.push(`  Run ID: ${report.runId}`);
  lines.push(`  Suite ID: ${report.suiteId}`);
  lines.push(`  Stop reason: ${report.summary.stopReason}`);
  lines.push(`  Iterations: ${report.summary.iterationsRun}`);
  lines.push(`  Versions created: ${report.summary.versionsCreated}`);
  lines.push(`  Total cost: $${report.summary.totalCost.toFixed(4)}`);
  lines.push("");

  // Pass rate
  lines.push("Pass Rate:");
  lines.push(`  Start: ${(report.summary.startPassRate * 100).toFixed(1)}%`);
  lines.push(`  End: ${(report.summary.endPassRate * 100).toFixed(1)}%`);
  lines.push(`  Best: ${(report.summary.bestPassRate * 100).toFixed(1)}%`);
  lines.push(
    `  Improvement: ${report.summary.improvement > 0 ? "+" : ""}${report.summary.improvement.toFixed(1)} percentage points`
  );
  lines.push("");

  // Trajectory
  if (report.trajectory.length > 0) {
    lines.push("Trajectory:");
    const trajectoryStr = report.trajectory
      .map((p) => `v${p.version}:${p.passRatePct.toFixed(0)}%`)
      .join(" → ");
    lines.push(`  ${trajectoryStr}`);
    lines.push("");
  }

  // Changes
  if (report.changes.length > 0) {
    lines.push("Key Changes:");
    for (const change of report.changes) {
      const deltaStr =
        change.passRateDelta >= 0
          ? `+${change.passRateDelta.toFixed(1)}%`
          : `${change.passRateDelta.toFixed(1)}%`;
      lines.push(`  v${change.fromVersion} → v${change.toVersion} (${deltaStr}):`);
      for (const desc of change.changes.slice(0, 3)) {
        lines.push(`    - ${desc}`);
      }
      if (change.changes.length > 3) {
        lines.push(`    ... and ${change.changes.length - 3} more`);
      }
    }
    lines.push("");
  }

  // Recommendations
  if (report.recommendations.length > 0) {
    lines.push("Recommendations:");
    for (const rec of report.recommendations) {
      lines.push(`  • ${rec}`);
    }
    lines.push("");
  }

  lines.push("═".repeat(60));

  return lines.join("\n");
}

/**
 * Format report as JSON.
 */
export function formatReportAsJson(report: OptimizationReport): string {
  return JSON.stringify(report, null, 2);
}

/**
 * Generate a compact trajectory string.
 */
export function formatTrajectoryCompact(
  iterations: OptimizationIteration[]
): string {
  return iterations
    .map((it) => `v${it.promptVersion}:${(it.passRate * 100).toFixed(0)}%`)
    .join(" → ");
}
