export function register(app, gauge) {
  app.get("/access", async () => {
    const depthCm = await gauge.readDepthCm();
    return depthCm < 120 ? "Open" : "Closed";
  });
}
