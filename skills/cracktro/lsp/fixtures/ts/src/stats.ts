import { add, square } from "./math.js";

export class Stats {
  sum(values: number[]): number {
    return values.reduce((total, value) => add(total, value), 0);
  }

  sumOfSquares(values: number[]): number {
    return this.sum(values.map(square));
  }
}

export function report(values: number[]): string {
  const stats = new Stats();
  return `${stats.sum(values)} ${stats.sumOfSquares(values)}`;
}
