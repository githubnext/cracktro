const revision = document.querySelector('script[src="/.cracktro/watch/client.js"]').dataset.revision;

let warned = false;
async function check() {
  try {
    const response = await fetch("/.cracktro/watch/revision");
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const current = await response.text();
    warned = false;
    if (current !== revision) {
      location.reload();
      return;
    }
  } catch (error) {
    if (!warned) console.warn(`Cracktro preview could not check for updates: ${error.message}`);
    warned = true;
  }
  setTimeout(check, 1000);
}

setTimeout(check, 1000);
