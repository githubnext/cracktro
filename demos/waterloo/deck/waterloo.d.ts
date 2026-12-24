interface Window {
  WaterlooStage: NonNullable<CracktroDeck.Config["kit"]>;
  WaterlooScenes: {
    FRONT: { p: number[]; t: number[]; f: number };
    allies: number[][];
    emperor(brush: unknown, x?: number, z?: number, scale?: number): void;
    visibleLine(brush: unknown, from?: number, to?: number): void;
  };
  WaterlooScore: CracktroDeck.Soundtrack & Required<Pick<CracktroDeck.Soundtrack, "bpm" | "motifs">>;
  WaterlooParts: NonNullable<CracktroDeck.Soundtrack["slides"]>;
  CracktroSoundtrack?(score: CracktroDeck.Soundtrack, kit: CracktroDeck.SynthKit, read: () => { time: number }): {
    enter(slide: { id: string }, time: number): void;
  };
}

declare namespace CracktroDeck {
  interface Sound {
    readonly drumKit?: SynthKit;
  }
}
