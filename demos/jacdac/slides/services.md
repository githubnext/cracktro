### Change the board. Keep the read. {#services}

#### Summary

Replace KittenBot’s Env Sensor with Kitronik’s Air Quality Board and bind the app to the new board’s Temperature service. The host reads the same register in degrees Celsius even though the device address and measured value can change.

#### Keywords

service contract, Jacdac device catalog, Temperature register, board swap, bind, KittenBot Env Sensor, Kitronik Air Quality Board

#### Captions

- My thermostat reads this little Env Sensor. What happens if I plug in the larger Air Quality Board instead?
- Swap them. The app has to find the new board and bind to its Temperature service. Watch the arrows: the app still asks for the same register.
- So should I expect exactly the same number back?
- No. Both boards report degrees Celsius, but each handles its own sensor. One might even return a sample it took earlier.

#### Steps

- The Air Quality Board replaces the Env Sensor in the Temperature service slot. The read request and °C return path stay put.

#### Reading

[
  {"type":"text","text":"KittenBot’s Env Sensor and Kitronik’s Air Quality Board both provide the Temperature service. The slot represents the app’s choice of service, not a physical socket. After binding to the replacement, the app reads the same register in °C. A board may return a stored sample instead of taking a new one."}
]

#### Visualization

slide-type: diagram
techniques: custom:service-socket, flow-diagram
composition: custom:fixed-register-path
animation: custom:board-swap

#### Rank

total: 97
scores: thesis 3, arc 3, focus 3, encoding 3, evidence 3, voice 3, memorability 2
fingerprint: a097af17b915
rubric: 3
ranked: 2026-12-31
why: Two distinct catalog boards trade places while the host, request and unit stay fixed. Captions distinguish matching units from matching readings.
fix: Direct labels: Swap boards and read the same temperature register. Name the register on the fixed request arrow.
