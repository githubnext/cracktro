declare namespace CracktroDeck.Sim {
  type CausalExpression =
    | { value: number }
    | { ref: string; lag?: never }
    | { op: "add" | "sub" | "mul" | "div" | "min" | "max"; args: [CausalExpression, CausalExpression] };
  interface CausalConfig {
    nodes: ({ name: string } & (
      | { draw: Distribution; equation?: never; probability?: never }
      | { equation: CausalExpression; draw?: never; probability?: never }
      | { probability: CausalExpression; draw?: never; equation?: never }
    ))[];
    treatment: string; outcome: string; assumptions: string;
    stratum?: string; selection?: string; batch?: number;
  }
  interface CausalState {
    samples: number; assumptions: string; data: Dataset;
    groups: {
      name: string; counts: number[];
      observed: StatisticalResult[]; interventions: StatisticalResult[];
      association?: StatisticalResult; effect?: StatisticalResult;
    }[];
    standardized?: StatisticalResult;
  }
  interface API {
    causal(config: CausalConfig): { model: string; config: CausalConfig };
  }
}
