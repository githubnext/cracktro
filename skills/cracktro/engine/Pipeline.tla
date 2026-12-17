---------------------------- MODULE Pipeline ----------------------------
EXTENDS Naturals, Sequences

\* Bounded reference semantics for pipeline.js. One tick is one second;
\* unlike the worker, this visits idle seconds as well as event times.
CONSTANTS Service, MaxWorkers, MaxInjected, Period, Horizon
TwoStages == <<1, 2>>
Stages == DOMAIN Service
VARIABLES now, injected, workers, queued, ends, completed
vars == <<now, injected, workers, queued, ends, completed>>

Init ==
    /\ now = 0
    /\ injected = 0
    /\ workers = [i \in Stages |-> 1]
    /\ queued = [i \in Stages |-> 0]
    /\ ends = [i \in Stages |-> <<>>]
    /\ completed = [i \in Stages |-> 0]

\* First collect every completion, then hand jobs downstream and dispatch.
\* Surviving jobs retain their deadlines even if capacity drops to zero.
Advance(t, burst, capacity) ==
    LET live[i \in Stages] == SelectSeq(ends[i], LAMBDA d : d > t)
        done[i \in Stages] == Len(ends[i]) - Len(live[i])
        arrivals == burst + (t \div Period) - (now \div Period)
        waiting[i \in Stages] ==
            queued[i] + (IF i = 1 THEN arrivals ELSE done[i-1])
        starts[i \in Stages] ==
            IF capacity[i] <= Len(live[i]) THEN 0
            ELSE IF waiting[i] + Len(live[i]) <= capacity[i] THEN waiting[i]
            ELSE capacity[i] - Len(live[i])
    IN  /\ now' = t
        /\ injected' = injected + burst
        /\ workers' = capacity
        /\ completed' = [i \in Stages |-> completed[i] + done[i]]
        /\ queued' = [i \in Stages |-> waiting[i] - starts[i]]
        /\ ends' = [i \in Stages |-> live[i] \o [j \in 1..starts[i] |-> t + Service[i]]]

Next ==
    \/ /\ now < Horizon
       /\ Advance(now + 1, 0, workers)
    \/ \E n \in 1..(MaxInjected - injected) : Advance(now, n, workers)
    \/ \E i \in Stages, w \in 0..MaxWorkers :
          Advance(now, 0, [workers EXCEPT ![i] = w])

Spec == Init /\ [][Next]_vars

Conservation ==
    \A i \in Stages :
        queued[i] + Len(ends[i]) + completed[i] =
            (IF i = 1 THEN injected + (now \div Period) ELSE completed[i-1])

WorkConserving ==
    \A i \in Stages :
        /\ queued[i] \in Nat
        /\ queued[i] = 0 \/ Len(ends[i]) >= workers[i]
        /\ Len(ends[i]) <= MaxWorkers
        /\ \A j \in DOMAIN ends[i] : ends[i][j] \in (now+1)..(now+Service[i])

NonPreemptive ==
    [][\A i \in Stages :
        /\ completed'[i] = completed[i] + Len(SelectSeq(ends[i], LAMBDA d : d = now'))
        /\ LET retained == SelectSeq(ends[i], LAMBDA d : d > now')
           IN SubSeq(ends'[i], 1, Len(retained)) = retained]_vars
=============================================================================
