/* global CracktroSim */
// Synthetic scaled logits are log(affinity): the query selects a row of each
// head's fixed score matrix. This is equivalent to one-hot Q dotted with
// projected K, with the dimension scaling already folded into K.
function mix(query, direction) {
  const favorite = Math.max(0, Math.min(2, query + direction));
  const runnerUp = query === favorite ? query - direction : query;
  const affinities = [0, 1, 2].map(position => position === favorite ? 7 : position === runnerUp ? 2 : 1);
  const total = affinities.reduce((sum, affinity) => sum + affinity, 0);
  // Softmax(log(affinity)) = affinity / total. With one-hot projected values,
  // each value's weight is also its coordinate in this illustrative output.
  return affinities.map(affinity => affinity / total);
}

CracktroSim.simulator({
  service:"cracktro.attention.v1.HeadComparison",
  model:"event-driven",
  capabilities:{ deterministic:true },
  types:{
    Input:{ query:[1, "uint32", "optional"] },
    State:{ query:[1, "uint32"], headOne:[2, "double", "repeated"], headTwo:[3, "double", "repeated"] },
  },
  input:"Input",
  state:"State",
  inputs:{ query:{ label:"Query word", min:0, max:2, step:1, default:1 } },
  init:() => ({ query:1 }),
  peek:() => null,
  step:() => false,
  onInput(state, { query }) { if (query !== undefined) state.query = query; },
  publicState:({ query }) => ({ query, headOne:mix(query, -1), headTwo:mix(query, 1) }),
});
