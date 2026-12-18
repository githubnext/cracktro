declare namespace CracktroDeck.Sim {
  type PopulationAttribute = { name: string } & (
    | { distribution: Distribution; expression?: never }
    | { expression: DynamicsExpression; distribution?: never }
  );
  interface PopulationConfig {
    population: Population;
    mixture?: { data: Dataset; weights: number[] };
    attributes?: PopulationAttribute[];
    outcome: string;
    cohort?: string;
    count: number;
    method?: "random" | "weighted" | "biased" | "cluster" | "stratified";
    replacement?: boolean;
    weight?: string;
  }
  interface PopulationState {
    size: number;
    draws: number;
    sample: Sample;
    populationMean: number;
    populationVariance: number;
    sampleMean?: number;
    sampleVariance?: number;
    error?: number;
    bias?: StatisticalResult;
    cohorts: { label: string; populationCount: number; sampleCount: number }[];
    distance?: number;
  }
  interface API {
    population(config: PopulationConfig): { model: string; config: PopulationConfig };
  }
}
