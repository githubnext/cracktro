window.CracktroDeck.slide({
  id: "ride-the-order",
  scope: true,
  build({ hbib, C, diorama, terrain, battleLight }) {
    return diorama({
      id: "ride-the-order", group: "trap", kicker: "Battlefield signals / Couriers", title: "An order takes hours",
      foot: ["18 June 1815. ", hbib("grouchy-walhain", "George Hooper"),
        " estimated the delivery time. Accounts differ. The road is illustrative."],
      beats: [
        { when: "10:00", light: battleLight(10), cam: { p: [0, 4, 11], t: [0, 1.2, 0], f: 34 },
          say: "Your chief of staff, Soult, writes to Marshal Grouchy. A courier must find him while his army is on the move.",
          alt: "A mounted courier waits beside French headquarters. Across the scene, blue ranks mark Grouchy’s force." },
        { when: "About 13:00", light: "noon", say: "By one account, the ride takes nearly three hours. By the time Grouchy reads your morning order, the battle has begun.",
          alt: "The courier has crossed the road to Grouchy’s troops. The order dated ten in the morning arrives in the afternoon." },
      ],
      labels: [
        { text: "Headquarters", pos: [-4, 2.5, -1] },
        { text: "10:00", pos: [-4, 1.8, -1] },
        { text: "Grouchy’s troops", cls: "fr", pos: [4, 2.5, -1] },
        { at: [1], text: "About 13:00", cls: "fr", pos: [4, 1.8, -1] },
      ],
      statics({ ground }) {
        terrain(ground, { heightAt: () => 0, soil: false, colorAt: (x, z) => Math.abs(z) < 1 ? C.cream : C.grass });
        ground.house(-4, 0, -2, 0, { w: 2.6, h: 1.3, d: 1.6, wall: C.plaster, roof: C.brick });
        for (let i = 0; i < 5; i++) for (let r = 0; r < 4; r++)
          ground.soldier(2.7 + i * .65, 0, -1.3 - r * .7, 0, { scale: 1, lod: 2 });
      },
      paint({ army }, k) {
        army.begin();
        const x = -4 + k(1) * 8;
        army.rider(x, 0, 0, Math.PI / 2, { kind: "courier", scale: 1.25, phase: x + 4 });
        army.at(x - .4, 1, .36).box(0, 0, 0, .5, .34, .1, C.cream).box(0, 0, .06, .1, .1, .04, C.red);
        army.end();
      },
    });
  },
});
