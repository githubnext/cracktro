/// <reference path="./viz.d.ts" />
export = CracktroContours;
declare namespace CracktroContours {
  type Grid = readonly (readonly number[])[];
  function segments(values: Grid, level: number): [CracktroViz.Point, CracktroViz.Point][];
  function fill(values: Grid, level: number): CracktroViz.Point[][];
  function address(point: CracktroViz.Point): CracktroViz.Point;
}
