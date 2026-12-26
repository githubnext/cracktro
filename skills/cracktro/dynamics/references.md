---
keywords: dynamics bibliography, Strogatz, Lorenz equations, Takens embedding, recurrence plots, basin stability, Lyapunov exponent, numerical continuation, vector field visualization, critical slowing down
---

# Dynamics: references and limits

Use these sources to check an equation, choose an analysis or qualify a
claim in a figure caption. The [model catalog](models.md) specifies the actual
sign conventions, initial states and parameter values. None of these works
supplies data about a particular team, repository or audience.

## Equations and phase-space geometry

- **S. H. Strogatz**, [*Nonlinear Dynamics and Chaos*, 3rd ed.](https://www.routledge.com/Nonlinear-Dynamics-and-Chaos-With-Applications-to-Physics-Biology-Chemistry-and-Engineering/Strogatz/p/book/9780367026509)
  (2024; [contents](https://urn.ub.unibe.ch/urn:ch:slsp:zbz:9780367026509:ihv:pdf)).
  Chapters 2–3 ground `exponential`, `logistic`, phase lines, potentials and
  the saddle-node, pitchfork and imperfect pitchfork (`cusp`) normal forms.
  Chapters 5–8 cover linear motion, local stability, competition (§6.4),
  pendula (§6.7), limit cycles and Hopf (§8.2). Chapters 9–10 and §§12.3–12.5
  connect maps, sections, Rössler and the forced double well (`duffing`).
  Normal forms are local descriptions. Linearization alone does not decide
  stability at a nonhyperbolic equilibrium.
- **M. W. Hirsch, S. Smale and R. L. Devaney**,
  [*Differential Equations, Dynamical Systems, and an Introduction to Chaos*, 3rd ed.](https://www.sciencedirect.com/book/monograph/9780123820105/differential-equations-dynamical-systems-and-an-introduction-to-chaos)
  (Academic Press, ISBN 9780123820105; [chapter index](https://www.educate.elsevier.com/book/details/9780123820105)).
  Chapters 1, 9 and 11 inform the harvested logistic model, nullcline
  overlays, gradient flows and interacting populations. Sections 7.2–7.6
  motivate checking trajectory uniqueness, perturbations and numerical
  accuracy separately. Uniqueness in full state does not forbid crossings
  in projection or under different drive phases. Compare §§12.3–12.4,
  14.6 and 15.3 for van der Pol, Hopf, Rössler and the discrete logistic map.
- **C. Rossant**, [*IPython Cookbook*, §15.7: Lotka–Volterra](https://ipython-books.github.io/157-analyzing-a-nonlinear-differential-system-lotka-volterra-predator-prey-equations/).
  Check the predator–prey signs and positive equilibrium: its `a,b,c,d`
  correspond here to `alpha,beta,gamma,delta`. Closed orbits in this ideal
  system are not evidence of attracting cycles in population data.
- **B. van der Pol**, [“On ‘relaxation-oscillations’”](https://doi.org/10.1080/14786442608564127),
  *Philosophical Magazine* 2 (1926), 978–992. Nonlinear damping motivates
  `vanDerPol`; the scaled example omits circuit details. Long slow arcs and
  fast jumps require a time-resolution check.
- **R. M. May**, [“Simple mathematical models with very complicated dynamics”](https://doi.org/10.1038/261459a0),
  *Nature* 261 (1976), 459–467. Fixed points, period doubling and apparently
  random motion in one-dimensional maps. Not a license to treat a sampled
  continuous logistic flow as `logisticMap`.
- **M. J. Feigenbaum**, [“Quantitative universality for a class of nonlinear transformations”](https://doi.org/10.1007/BF01020332),
  *Journal of Statistical Physics* 19 (1978), 25–52. Motivates zooming into
  successive period doublings. The scaling pertains to a class of maps; a
  small sampled sweep neither estimates the limiting ratio reliably nor
  predicts every transition to chaos.
- **E. N. Lorenz**, [“Deterministic Nonperiodic Flow”](https://journals.ametsoc.org/abstract/journals/atsc/20/2/1520-0469_1963_020_0130_dnf_2_0_co_2.xml),
  *Journal of the Atmospheric Sciences* 20 (1963), 130–141, equations 25–27.
  Source of the convection-mode flow and the nearby-start comparison.
  A pair of separating projected trajectories is not a proof of chaos or a
  quantitative weather forecast.
- **O. E. Rössler**, [“An equation for continuous chaos”](https://www.sciencedirect.com/science/article/pii/0375960176901018),
  *Physics Letters A* 57 (1976), 397–398. A low-dimensional flow with a
  folded return map. The catalog uses the common three-parameter convention;
  the original paper does not establish chaos at every choice of parameters.
- **K. T. Alligood, T. D. Sauer and J. A. Yorke**, [*Chaos: An Introduction to Dynamical Systems*](https://doi.org/10.1007/978-3-642-59281-2)
  (1996), and **E. Ott**, [*Chaos in Dynamical Systems*, 2nd ed.](https://doi.org/10.1017/CBO9780511803260)
  (2002). Background for invariant sets, basin boundaries, returns and
  transients. Finite-time endpoint classification on a grid can miss narrow
  basins and cannot certify a separatrix or a fractal boundary.
- **P. J. Menck, J. Heitzig, N. Marwan and J. Kurths**,
  [“How basin stability complements the linear-stability paradigm”](https://doi.org/10.1038/nphys2516),
  *Nature Physics* 9 (2013), 89–92. Pair a local stability label with
  the outcomes of finite perturbations. Basin stability depends on a
  perturbation distribution: report the sampled region, weights, target
  tolerance, horizon and unresolved starts. Counting colored grid cells
  alone does not establish a system-wide probability of recovery.

## Feedback and operations

- **J. D. Sterman**, [*Business Dynamics: Systems Thinking and Modeling for a Complex World*](https://ocw.mit.edu/courses/15-871-introduction-to-system-dynamics-fall-2013/pages/readings/)
  (2000), chapters 6–8. Distinguish a stock from a rate; trace reinforcing
  and balancing loops. `reinforcing`, `balancing` and the fixed quota in
  `resource` are synthetic teaching choices, not empirical policy models.
- **D. V. Lindley**, [“The theory of queues with a single server”](https://doi.org/10.1017/S0305004100027638),
  *Proceedings of the Cambridge Philosophical Society* 48 (1952), 277–289.
  `queue` takes the idea of reflecting accumulated work at zero. Its per-tick
  aggregate job balance is **not** Lindley's customer waiting-time experiment.
- **`review` is original and synthetic**. The [equations and derivation](models.md#synthetic-review-backlog-and-participation)
  specify what can be inferred under this chosen saturation and recovery law.
  The references on feedback and queues do not validate its participation
  mechanism, establish causality or calibrate its parameters.

## Numerical methods and analysis tools

- **E. Hairer, S. P. Nørsett and G. Wanner**, [*Solving Ordinary Differential Equations I: Nonstiff Problems*](https://doi.org/10.1007/978-3-540-78862-1),
  chapter II. Explicit Runge–Kutta methods and local error control. The
  [runtime](../engine/phase.js) offers Euler, classical RK4 and RK4 step
  doubling, not a stiff solver. The difference between two half-steps and
  one full step, divided by 15, estimates the fine local error in the
  asymptotic regime, not a bound on total trajectory error.
- **Y. A. Kuznetsov**, [*Elements of Applied Bifurcation Theory*, 4th ed.](https://searchworks.stanford.edu/selections/14779377)
  (2023), and **E. J. Doedel et al.**, [AUTO-07P](https://archive-dsweb.siam.org/Software/auto-07p-1.html).
  Distinguish branch continuation and bifurcation tests from the
  [sampled sweep](../engine/phase-analysis.js). Forward simulation can
  skip unstable branches; finer grids do not turn it into continuation.
- **G. Datseris**, [“DynamicalSystems.jl: A Julia software library for chaos and nonlinear dynamics”](https://doi.org/10.21105/joss.00598),
  *JOSS* 3 (2018), 598. Compare system definitions, dataset analysis, orbit
  diagrams and sections. This is a methodological reference, not a runtime
  dependency or a claim of diagnostic parity.

## Observations and inference

The [observation tools](../engine/phase-observations.js) summarize the samples
provided. Report the observable, time base, record length, discarded transient,
normalization, lag, neighborhood and fit window as applicable.

- **F. Takens**, [“Detecting strange attractors in turbulence”](https://doi.org/10.1007/BFb0091924),
  *Lecture Notes in Mathematics* 898 (1981), 366–381. Motivates delay
  coordinates. The embedding result assumes generic smooth observations
  and dynamics on a compact manifold, with sufficient dimension. A noisy
  finite delay plot does not recover known physical state.
- **J.-P. Eckmann, S. Oliffson Kamphorst and D. Ruelle**, [“Recurrence Plots of Dynamical Systems”](https://doi.org/10.1209/0295-5075/4/9/004),
  *Europhysics Letters* 4 (1987), 973–977. A mark indicates proximity, not
  an exact return. Change the radius, coordinate scaling and temporal exclusion
  before interpreting diagonal or block structure.
- **J. Theiler**, [“Spurious dimension from correlation algorithms applied to limited time-series data”](https://doi.org/10.1103/PhysRevA.34.2427),
  *Physical Review A* 34 (1986), 2427–2432. Motivates excluding temporal
  neighbors in recurrence and neighbor-divergence calculations. Such exclusion
  reduces serial-neighbor bias; it does not make all remaining pairs independent.
- **A. Wolf, J. B. Swift, H. L. Swinney and J. A. Vastano**,
  [“Determining Lyapunov exponents from a time series”](https://www.sciencedirect.com/science/article/pii/0167278985900119),
  *Physica D* 16 (1985), 285–317. Follow nearby reconstructed states over
  short intervals, then replace separated neighbors while controlling the
  change in orientation. This distinction matters when a displayed pair
  saturates: its subsequent separation is no longer a local expansion rate.
  The engine's `lyapunov` uses the Rosenstein-style fit below, not Wolf's
  replacement algorithm.
- **M. T. Rosenstein, J. J. Collins and C. J. De Luca**, [“A practical method for calculating largest Lyapunov exponents from small data sets”](https://www.sciencedirect.com/science/article/pii/016727899390009P),
  *Physica D* 65 (1993), 117–134. The nearest-neighbor estimate fits mean
  log separation versus elapsed time. Look for a sustained scaling region
  before saturation. Distinguish this estimate from two-trajectory finite-time
  divergence and from a full variational Lyapunov spectrum.
- **H. Kantz and T. Schreiber**, [*Nonlinear Time Series Analysis*, 2nd ed.](https://doi.org/10.1017/CBO9780511755798)
  (2003), and **J. Theiler et al.**, [“Testing for nonlinearity in time series: the method of surrogate data”](https://www.sciencedirect.com/science/article/abs/pii/016727899290102S)
  (1992). Check sampling, noise, stationarity and alternative explanations.
  A visually interesting pattern does not reject a stochastic null; showing
  the pattern alone performs no surrogate-data test.
- **M. Scheffer et al.**, [“Early-warning signals for critical transitions”](https://doi.org/10.1038/nature08227),
  *Nature* 461 (2009), 53–59. Compare recovery after equal, small perturbations
  as `saddleNode` approaches its fold. Under stochastic forcing, increasing
  lag-one autocorrelation and variance can accompany critical slowing down.
  Sampling cadence, changing noise or trends can mimic these signals; their
  presence or absence cannot date or rule out a transition.
- **F. J. Harris**, [“On the use of windows for harmonic analysis with the discrete Fourier transform”](https://doi.org/10.1109/PROC.1978.10837),
  *Proceedings of the IEEE* 66 (1978), 51–83. Rectangular versus Hann windowing
  trades leakage against frequency resolution. Neither repairs aliasing,
  irregular sampling or a record too short to resolve a period.

## Visual evidence

- **D. H. Laidlaw et al.**, [“Comparing 2D Vector Field Visualization Methods: A User Study”](https://ieeexplore.ieee.org/abstract/document/1359732),
  *IEEE TVCG* 11 (2005), 59–70. Choose arrows, integral curves and critical
  point labels according to the reading task. Results on tested two-dimensional
  fields do not rank all renderers or projections. A normalized arrow shows
  direction, not speed.
- **B. Cabral and L. C. Leedom**, [“Imaging Vector Fields Using Line Integral Convolution”](https://doi.org/10.1145/166117.166151),
  *SIGGRAPH* (1993), 263–270. A useful contrast to explicit arrows and paths:
  texture can reveal orientation while obscuring direction and travel time.
  A raster of sample counts or basin classes is not line integral convolution.
