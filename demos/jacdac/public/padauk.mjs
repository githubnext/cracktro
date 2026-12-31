export const capacities = [64, 88, 96];
export const allocation = [
  [24, "Shared RX/TX buffer", "buffer"],
  [6, "Stack, including interrupts", "stack"],
  [2, "Pending ACK CRC", "crc"],
  [1, "Example response flags", "flags"],
];
export const phases = ["Listen", "Process RX", "Reserve wire", "Build TX", "Bit-bang TX"];
const masks = { temperature: 1, variant: 2, announce: 4 };

// Teaching projection of PLDI §5.3.2, not a PADAUK emulator or a Jacdac serializer.
export function padauk() {
  let pending = 0, ack = false, phase = 0, built, requests = 0;
  return {
    receive(response, requiresAck) {
      if (phase > 1 || !Object.hasOwn(masks, response)) return false;
      pending |= masks[response];
      ack ||= requiresAck;
      requests++;
      phase = 1;
      return true;
    },
    advance() {
      switch (phase) {
        case 0: break;
        case 1: phase = 2; break;
        case 2:
          built = ack ? "ACK (latched CRC)" : Object.keys(masks).find(key => pending & masks[key]);
          if (ack) ack = false;
          else pending &= ~masks[built];
          phase = 3;
          break;
        case 3: phase = 4; break;
        case 4:
          built = undefined;
          phase = pending || ack ? 1 : 0;
          break;
      }
    },
    state() { return { pending, ack, phase, built, requests }; },
  };
}
