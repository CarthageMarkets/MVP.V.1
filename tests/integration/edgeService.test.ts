import { describe, expect, it } from "vitest";
import { getComparator, getEdgePayload } from "@/modules/edge/service";

describe("getEdgePayload", () => {
  it("returns degraded message and hides recommendation when gate is closed", () => {
    const data = getEdgePayload(
      "p1",
      "m1",
      {
        freshnessMinutes: 120,
        maxFreshnessMinutes: 60,
        ingestOk: true,
        scoringOk: true
      },
      {
        mode: "success",
        comparatorScore: 0.95
      }
    );

    expect(data.gate.allow).toBe(false);
    expect(data.degradedMessage).toBeTruthy();
    expect(data.recommendationVisible).toBe(false);
  });

  it("returns active payload and visible recommendation when gate is open and comparator is eligible", () => {
    const data = getEdgePayload(
      "p1",
      "m1",
      {
        freshnessMinutes: 10,
        maxFreshnessMinutes: 60,
        ingestOk: true,
        scoringOk: true
      },
      {
        mode: "success",
        comparatorScore: 0.92
      }
    );

    expect(data.gate.allow).toBe(true);
    expect(data.recommendationVisible).toBe(true);
    expect(data.comparator.data?.confidenceState).toBe("eligible");
    expect(data.context.data?.positionId).toBe("p1");
  });
});

describe("getComparator", () => {
  it("returns success state when confidence is >= 0.90", () => {
    const result = getComparator("m1", 0.93);

    expect(result.status).toBe("success");
    expect(result.confidenceState).toBe("eligible");
    expect(result.venue).toBeTruthy();
    expect(result.error).toBeNull();
  });

  it("returns low-confidence state below 0.80", () => {
    const result = getComparator("m1", 0.79);

    expect(result.status).toBe("low_confidence");
    expect(result.confidenceState).toBe("hidden");
    expect(result.venue).toBeNull();
    expect(result.error).toBeNull();
  });

  it("returns comparator error state when forced", () => {
    const result = getComparator("m1", 0.95, { forceError: true });

    expect(result.status).toBe("error");
    expect(result.error?.code).toBe("INTERNAL_ERROR");
    expect(result.venue).toBeNull();
  });
});
