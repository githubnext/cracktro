export async function order(queue, ticket) {
  await queue.publish("orders", ticket);
  return "Accepted";
}
