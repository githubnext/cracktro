try {
  const response = await fetch(process.argv[2], { signal: AbortSignal.timeout(3000) });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  console.log(await response.text());
} catch (error) {
  console.error(error.cause?.code ?? error.code ?? error.message);
  process.exitCode = 1;
}
