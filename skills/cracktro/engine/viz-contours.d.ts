/// <reference path="./viz.d.ts" />
export = CracktroContours;
declare global {
namespace CracktroContours {
  type Grid = readonly (readonly number[])[];
  function segments(values: Grid, level: number): [CracktroViz.Point, CracktroViz.Point][];
  function fill(values: Grid, level: number): CracktroViz.Point[][];
}
interface Window { CracktroContours?: typeof CracktroContours }
}
