export async function display() {
  const response = await fetch("/access");
  return response.text();
}
