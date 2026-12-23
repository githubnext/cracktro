window.CracktroDeck.slide({
  id: "three-choices",
  experience: { soundtrack: false },
  build({ art, text, mono, rect, path, disc, g, at, draw, see, frame, pipe, film, photo }) {
    const visual = art("Three branches off a shared pipe: video trades picture detail, Web compresses images, and speech moves the first pass of recognition to the client.", [
      pipe("M18 224H139Q200 224 200 162v-36q0-37 47-37h1128", 31),
      pipe("M200 225h1175", 31), pipe("M200 225v99q0 54 54 54h1121", 31),
      disc(200, 224, 52, "ink"), disc(200, 224, 37, "mint"),
      path("M179 224h41m-20-21v42", "line"), mono(36, 185, "ONE LINK"),
      g({ class: "ody-lane ody-lane-video" }, text(328, 51, "Xanim video", "label"), mono(1335, 50, "SELECT A SERVER TRACK", "end"),
      film(642, 60), film(744, 60), film(846, 60),
      g({ class: "film film-low" }, film(948, 60, 88, 63, "orange")),
      see(0, mono(1077, 96, "JPEG 99 / JPEG 50 / B&W"), 0),
      see(1, [draw("M356 89h270"), mono(1077, 96, "JPEG 99 / JPEG 50 / B&W"),
        text(1055, 156, "Choose a cheaper track")])),
      g({ class: "ody-lane ody-lane-web" }, text(328, 193, "Netscape Web", "label"), mono(1335, 193, "SERVE A SMALLER IMAGE", "end"),
      photo(642, 191, 102), g({ class: "film compress" }, photo(780, 191, 102, true)),
      see(1, [draw("M355 225h271"), text(982, 272, "Choose compression"),
        mono(982, 300, "WARDEN → DISTILLER → IMAGE")])),
      g({ class: "ody-lane ody-lane-speech" }, text(328, 342, "Janus speech", "label"), mono(1335, 343, "MOVE WORK, NOT QUALITY", "end"),
      rect(635, 354, 500, 48, "cream", 24), path("M885 360v37", "thin dash"),
      mono(699, 385, "LAPTOP"), mono(1017, 385, "SERVER"),
      g({ class: "packet relocate" }, at(932, 378, disc(0, 0, 31, "orange"), mono(0, 6, "1ST", "middle", "reverse"))),
      see(0, text(635, 452, "Remote: send raw audio to the server."), 1),
      see(2, [draw("M934 426H750m14-9-14 9 14 9", "warm-line"),
        text(635, 471, "Hybrid: run the first pass locally; server finishes.")])),
    ]);
    return frame("The design", "03 / Three ways to adapt", "Each app sheds a different cost",
      "Video and Web can send fewer bytes. Speech can process some of those bytes before sending them.", visual,
      "Schematic · speech recognition quality was unchanged in the prototype comparison", 2);
  },
});
