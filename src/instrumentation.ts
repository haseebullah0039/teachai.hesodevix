/** Runs once when the server starts: bring an older database up to date so a deployment never has to be fixed by hand. */
export async function register() {
  if (process.env.NEXT_RUNTIME === 'nodejs') {
    const { migrate } = await import('./lib/migrate');
    await migrate();
  }
}
