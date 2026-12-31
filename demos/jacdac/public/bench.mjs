import {
  CMD_GET_REG, ControlCmd, createUSBTransport, deviceCatalog,
  FRAME_PROCESS, JDBus, JDServerServiceProvider, LightBulbReg, PACKET_PROCESS, REFRESH,
  REGISTER_REFRESH_TIMEOUT, REPORT_RECEIVE, RoleManager, SRV_BUTTON,
  SRV_LIGHT_BULB, SRV_TEMPERATURE, TemperatureReg, addServiceProvider, randomDeviceId,
  serviceProviderDefinitions, serviceSpecificationFromClassIdentifier,
} from "./third-party/jacdac.mjs";

export const modules = {
  temperature: { label: "Thermometer A", template: "thermometer (outdoor)", serviceClass: SRV_TEMPERATURE },
  spare: { label: "Thermometer B", template: "thermometer (soil)", serviceClass: SRV_TEMPERATURE },
  lamp: { label: "Lamp", template: "light bulb", serviceClass: SRV_LIGHT_BULB },
  button: { label: "Button", template: "button", serviceClass: SRV_BUTTON },
};

const roles = { temperature: "ambient", lamp: "indicator", button: "trigger" };
const catalog = serviceProviderDefinitions();

class BenchProvider extends JDServerServiceProvider {
  delayedSend(packet, time) {
    // sendEvent awaits its first transmission before scheduling repeats; the module may have been unplugged meanwhile.
    if (this.bus) super.delayedSend(packet, time);
  }
}
export const hex = (n, width = 2) => n.toString(16).padStart(width, "0").toUpperCase();
export const bytes = data => Array.from(data, n => hex(n)).join(" ");

function kind(packet) {
  if (packet.isCRCAck) return "ACK";
  if (packet.isAnnounce) return "Advertisement";
  if (packet.isEvent) return "Event";
  if (packet.isCommand) {
    if (packet.isRegisterGet) return "Read";
    if (packet.isRegisterSet) return "Write";
    return "Command";
  }
  return "Report";
}

export function createBench() {
  const bus = new JDBus([], { client: true, serviceProviderIdSalt: "cracktro-jacdac-bench" });
  bus.backgroundRefreshRegisters = false;
  const manager = new RoleManager(bus, Object.entries(roles).map(([key, role]) => ({
    role, serviceClass: modules[key].serviceClass,
  })));
  const plugged = new Map(), listeners = new Set(), trace = [];
  const moduleIds = Object.fromEntries(Object.keys(modules).map(key => [key, randomDeviceId()]));
  let serial = 0, frames = 0, octets = 0, usb, removeUSB, lampOn = false, preferredAmbient;
  const notify = () => listeners.forEach(fn => fn());
  const bound = role => manager.service(role);
  const service = key => plugged.get(key)?.services()[1];
  const name = device => {
    if (device.deviceId === bus.selfDeviceId) return "Bench host";
    const key = Array.from(plugged).find(([, provider]) => provider.deviceId === device.deviceId)?.[0];
    return modules[key]?.label ?? `External ${device.shortId}`;
  };

  bus.on(FRAME_PROCESS, frame => { frames++; octets += frame.length; });
  bus.on(PACKET_PROCESS, packet => {
    const type = kind(packet);
    if (type === "Advertisement" && packet.deviceIdentifier === bus.selfDeviceId) return;
    const classId = packet.serviceClass;
    const spec = serviceSpecificationFromClassIdentifier(classId);
    const entry = {
      id: ++serial, type, time: packet.timestamp, address: packet.deviceIdentifier,
      endpoint: packet.device ? name(packet.device) : packet.deviceIdentifier,
      service: spec?.name ?? packet.friendlyServiceName, command: packet.friendlyCommandName,
      index: packet.serviceIndex, code: packet.serviceCommand, ack: packet.requiresAck,
      crc: packet.crc, raw: packet.toBuffer(),
    };
    trace.unshift(entry);
    if (trace.length > 120) trace.pop();
    notify();
  });
  manager.on("change", () => {
    const ambient = bound("ambient");
    // Keep an advertised replacement on standby until the current binding is lost.
    if (ambient && ambient.device.deviceId !== preferredAmbient) {
      preferredAmbient = ambient.device.deviceId;
      manager.updateRole("ambient", SRV_TEMPERATURE, preferredAmbient, ambient.serviceIndex);
    }
    notify();
  });

  function toggle(key) {
    const old = plugged.get(key);
    if (old) {
      bus.removeServiceProvider(old);
      plugged.delete(key);
      if (key === "lamp") lampOn = false;
    } else {
      const def = catalog.find(item => item.name === modules[key].template);
      if (!def) throw new Error(`Missing official simulator: ${modules[key].template}`);
      const provider = addServiceProvider(bus, { ...def,
        factory: services => new BenchProvider(def.name, services, { deviceId: moduleIds[key], deviceDescription: def.name }),
      });
      plugged.set(key, provider);
      if (key === "temperature" || key === "spare") temperature(key, 22);
    }
    notify();
    return !old;
  }

  function temperature(key, value) {
    const sensor = service(key);
    if (!sensor) throw new Error("Plug in that thermometer first.");
    sensor.reading.setValues([value]);
    notify();
  }

  function swapAmbient() {
    const before = bound("ambient");
    const current = before && ["temperature", "spare"].find(key => plugged.get(key)?.deviceId === before.device.deviceId);
    if (!current) throw new Error("Bind ambient to a virtual thermometer first.");
    const spare = plugged.get(current === "temperature" ? "spare" : "temperature");
    if (!spare || !bus.services({ serviceClass: SRV_TEMPERATURE }).some(item => item.device.deviceId === spare.deviceId))
      throw new Error("Plug in the other thermometer and wait for its advertisement.");
    const describe = target => `${name(target.device)} (${target.device.deviceId})`;
    const from = describe(before);
    toggle(current);
    const after = bound("ambient");
    return after ? `Ambient rebound: ${from} → ${describe(after)}.` : `Ambient is now unbound (previously ${from}).`;
  }

  async function read(ack = false) {
    const thermometer = bound("ambient");
    if (!thermometer) throw new Error("Connect a thermometer and wait for its advertisement.");
    const register = thermometer.register(TemperatureReg.Temperature);
    const { promise: report, resolve } = Promise.withResolvers();
    const receive = () => resolve(register.unpackedValue?.[0]);
    register.on(REPORT_RECEIVE, receive);
    const timeout = setTimeout(resolve, REGISTER_REFRESH_TIMEOUT);
    try {
      const [value] = await Promise.all([report,
        thermometer.sendCmdAsync(CMD_GET_REG | TemperatureReg.Temperature, undefined, ack)]);
      return value;
    } finally {
      clearTimeout(timeout);
      register.off(REPORT_RECEIVE, receive);
    }
  }

  async function lamp(on) {
    const indicator = bound("indicator");
    if (!indicator) throw new Error("Connect a lamp and wait for its advertisement.");
    await indicator.register(LightBulbReg.Brightness).sendSetPackedAsync([on ? 1 : 0]);
    lampOn = on;
    notify();
  }

  async function press(held) {
    const button = service("button");
    if (!button) throw new Error("Connect the virtual button first.");
    if (held) await button.down();
    else await button.up();
    button.emit(REFRESH);
  }

  async function ping() {
    const thermometer = bound("ambient");
    if (!thermometer) throw new Error("Connect a thermometer and wait for its advertisement.");
    await thermometer.device.services()[0].sendCmdAsync(ControlCmd.Noop);
  }

  async function connectUSB() {
    if (!navigator.usb) throw new Error("WebUSB needs a compatible Chromium browser and a secure origin.");
    if (usb?.connected) return;
    if (!usb) {
      usb = createUSBTransport();
      if (!usb) throw new Error("WebUSB transport is unavailable.");
      usb.on("change", notify);
      removeUSB = bus.addTransport(usb);
    }
    // Connect this transport only, in response to a user gesture.
    await usb.connect();
    if (!usb.connected) throw new Error("No compatible Jacdac bridge was connected.");
    notify();
  }

  async function disconnectUSB() {
    if (!usb) return;
    await removeUSB();
    usb.dispose();
    usb = undefined;
    removeUSB = undefined;
    notify();
  }

  return {
    trace, toggle, temperature, swapAmbient, read, lamp, press, ping, connectUSB, disconnectUSB,
    subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn); },
    get plugged() { return Array.from(plugged.keys()); },
    get lampOn() { return lampOn; },
    get usbConnected() { return !!usb?.connected; },
    get counters() { return { frames, octets }; },
    get devices() {
      return bus.devices().filter(device => device !== bus.selfDevice && device.services().length > 1)
        .map(device => ({ name: name(device), id: device.deviceId }));
    },
    binding(role) {
      const target = bound(role);
      return target && { name: name(target.device), id: target.device.deviceId, index: target.serviceIndex };
    },
    buttonState() { return !!service("button")?.reading.values()[0]; },
    reading(key) { return service(key)?.reading.values()[0]; },
    clear() { trace.length = frames = octets = 0; notify(); },
    async dispose() { manager.unmount(); bus.clearServiceProviders(); await bus.dispose(); },
  };
}

export function catalogExample(key) {
  const { serviceClass } = modules[key];
  return {
    service: serviceSpecificationFromClassIdentifier(serviceClass),
    devices: deviceCatalog.specificationsForService(serviceClass, { includeExperimental: true }).slice(0, 3),
  };
}
