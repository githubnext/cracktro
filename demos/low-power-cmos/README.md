# Same Beat, Less Power

An interactive reading of Chandrakasan, Sheng, and Brodersen's 1992 paper
[*Low-Power CMOS Digital Design*](https://doi.org/10.1109/4.126534). Change
the voltage, see where the old clock stops working, and compare what an extra
register or a second circuit buys at the same output rate.

Run this from the repository root and open the printed preview URL:

```sh
node .github/scripts/recompile-decks.mjs
node skills/cracktro/serve.mjs --dir demos/low-power-cmos --serve . --port 0
```

Press **I** to switch layouts. In spatial mode, **Esc** shows the spread,
**Left/Right** zoom out and select slides, and **Enter** opens the selected panel.
Use **Space** inside a panel to advance and reveal comparisons. Tab to the voltage slider
and use its arrow keys to adjust the voltage. The deck starts muted; press **M**
for its original score, *Tick Budget*. The Reading view includes a text
equivalent for each diagram. The [evidence ledger](refresh/chandrakasan-paper.md)
distinguishes the teaching model from the original observations and the paper's
layout-based calculations.

On the silicon comparison, each row pairs a layout name with its supply voltage;
area and power use separate scales relative to the basic layout.
