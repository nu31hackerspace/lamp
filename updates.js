// Keep the cached app usable when the installation server is unreachable.
export function watchUpdates(worker, page, win, apply) {
  let controlled = !!worker.controller;
  worker.addEventListener("controllerchange", () => {
    if (controlled && worker.controller) apply();
    controlled = !!worker.controller;
  });

  let pending = false;
  async function check() {
    if (pending || page.hidden) return;
    pending = true;
    try {
      const registration = await worker.register("./sw.js", { updateViaCache: "none" });
      if (registration.active) await registration.update();
    } catch {
      // Offline or USB disconnected. Retry on the next check.
    } finally {
      pending = false;
    }
  }
  page.addEventListener("visibilitychange", check);
  win.addEventListener("online", check);
  win.setInterval(check, 15 * 60 * 1000);
  return check();
}
