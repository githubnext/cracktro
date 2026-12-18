declare namespace CracktroDeck.Sim {
  type InferenceConfig = { batch?: number; alpha?: number; comparisons?: number } & (
    | { method: "sampling"; data: Dataset; column: string; size: number }
    | { method: "independent" | "paired"; data: Dataset; a: string; b: string }
    | { method: "power"; size: number; effect: number }
  );
  interface InferenceState {
    samples: number;
    cutoff: number;
    result?: StatisticalResult;
    theoreticalSE?: number;
    standardizedEffect?: number;
    extreme?: number;
    pValue?: number;
    reject?: boolean;
    falsePositive?: number;
    familyError?: number;
    adjustedFamilyError?: number;
    power?: number;
    falseNegative?: number;
  }
  interface API {
    inference(config: InferenceConfig): { model: string; config: InferenceConfig };
  }
}
