declare namespace CracktroDeck.Sim {
  type BayesConfig = (
    | { family: "beta"; alpha: number; beta: number }
    | { family: "normal"; mean: number; sd: number; noise: number }
    | { family: "binary"; baseRate: number; sensitivity: number; falsePositive: number }
  ) & (
    | { data: Dataset; column: string; truth?: never; count?: never }
    | { truth: number; count: number; data?: never; column?: never }
  ) & { level?: number };
  interface BayesDistribution extends StatisticalResult {
    sd: number; alpha?: number; beta?: number;
  }
  interface BayesState {
    family: BayesConfig["family"]; observations: number; last?: number; level: number;
    prior: BayesDistribution; posterior: BayesDistribution; predictive: BayesDistribution;
    likelihood: { successes?: number; mean?: number; sd?: number; logTrue?: number; logFalse?: number };
  }
  interface API {
    bayes(config: BayesConfig): { model: string; config: BayesConfig };
  }
}
