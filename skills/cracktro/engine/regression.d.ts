declare namespace CracktroDeck.Sim {
  interface RegressionConfig {
    data: Dataset;
    predictors: string[];
    response: string;
    family?: "linear" | "logistic";
    ridge?: number;
    validation?: number;
    test?: number;
    predict?: number[];
  }
  interface RegressionScore {
    name: string;
    count: number;
    rmse: number;
    r2?: number;
    logLoss?: number;
  }
  interface RegressionObservation {
    index: number;
    split: string;
    fitted: number;
    residual: number;
    leverage?: number;
    standardized?: number;
    cook?: number;
  }
  interface RegressionState {
    fits: number;
    associations: { name: string; covariance: number; correlation: number }[];
    coefficients: StatisticalResult[];
    scores: RegressionScore[];
    observations: RegressionObservation[];
    prediction?: StatisticalResult;
  }
  interface API {
    regression(config: RegressionConfig): { model: string; config: RegressionConfig };
  }
}
