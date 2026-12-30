export function start(queue, printer) {
  queue.subscribe("orders", ticket => printer.print(ticket));
}
