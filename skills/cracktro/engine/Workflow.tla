---------------------------- MODULE Workflow ----------------------------
EXTENDS Naturals, FiniteSets

\* Abstract a burst of jobs: implementation forks to two checks, then review
\* either accepts the job or sends it back. Ignore timing and resource limits;
\* explore every interleaving of check completions and all review outcomes.
CONSTANTS Jobs, Limit
Checks == {"test", "lint"}
VARIABLES ready, running, left, review, shipped, failed, retries
vars == <<ready, running, left, review, shipped, failed, retries>>

Init ==
    /\ ready = Jobs
    /\ running = {}
    /\ left = [j \in Jobs |-> 0]
    /\ review = {}
    /\ shipped = {}
    /\ failed = {}
    /\ retries = [j \in Jobs |-> 0]

Fork(j) ==
    /\ j \in ready
    /\ ready' = ready \ {j}
    /\ running' = running \cup ({j} \X Checks)
    /\ left' = [left EXCEPT ![j] = Cardinality(Checks)]
    /\ UNCHANGED <<review, shipped, failed, retries>>

Finish(j, c) ==
    /\ <<j, c>> \in running
    /\ running' = running \ {<<j, c>>}
    /\ left' = [left EXCEPT ![j] = @ - 1]
    /\ review' = IF left[j] = 1 THEN review \cup {j} ELSE review
    /\ UNCHANGED <<ready, shipped, failed, retries>>

Review(j) ==
    /\ j \in review
    /\ review' = review \ {j}
    /\ UNCHANGED <<running, left>>
    /\ \/ /\ shipped' = shipped \cup {j}
          /\ UNCHANGED <<failed, ready, retries>>
       \/ /\ retries[j] < Limit
          /\ retries' = [retries EXCEPT ![j] = @ + 1]
          /\ ready' = ready \cup {j}
          /\ UNCHANGED <<shipped, failed>>
       \/ /\ retries[j] = Limit
          /\ failed' = failed \cup {j}
          /\ UNCHANGED <<shipped, ready, retries>>

Next ==
    \/ \E j \in Jobs : Fork(j) \/ Review(j) \/ \E c \in Checks : Finish(j, c)
    \/ /\ shipped \cup failed = Jobs
       /\ UNCHANGED vars

Spec == Init /\ [][Next]_vars

Has(j, group) == IF j \in group THEN 1 ELSE 0
Conservation ==
    \A j \in Jobs :
        LET active == {c \in Checks : <<j, c>> \in running}
        IN  /\ left[j] = Cardinality(active)
            /\ Has(j, ready) + (IF active = {} THEN 0 ELSE 1) +
               Has(j, review) + Has(j, shipped) + Has(j, failed) = 1
            /\ retries[j] \in 0..Limit
            /\ (j \in failed => retries[j] = Limit)
=============================================================================
