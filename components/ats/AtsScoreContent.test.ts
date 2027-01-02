import { describe, expect, it } from "vitest";
import { runAllChecks } from "@/lib/ats-rules";
import { CHECK_GROUPS } from "./AtsScoreContent";

describe("/ats-score copy", () => {
  it("lists exactly the checks the engine runs", () => {
    const listed = CHECK_GROUPS.flatMap(group => group.checks.map(name => name.toLowerCase()));
    const run = runAllChecks("").checks.map(check => check.label.toLowerCase());
    expect(
      listed.sort(),
      "update CHECK_GROUPS in AtsScoreContent.tsx to match the labels in lib/ats-rules.ts",
    ).toEqual(run.sort());
  });
});
