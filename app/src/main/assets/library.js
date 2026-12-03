"use strict";

// Keep the report and its playlist membership consistent even if the app exits mid-write.
const Library = (() => {
  const request = req => new Promise((resolve, reject) => {
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });

  async function open(legacyReport, legacyQueue, sampleId) {
    const opening = indexedDB.open("open-reference-reader", 1);
    opening.onupgradeneeded = () => {
      opening.result.createObjectStore("reports", { keyPath: "id" });
      opening.result.createObjectStore("settings");
    };
    const db = await request(opening);
    db.onversionchange = () => db.close();

    async function transact(mode, work) {
      const tx = db.transaction(["reports", "settings"], mode);
      const done = new Promise((resolve, reject) => {
        tx.oncomplete = resolve;
        tx.onabort = () => reject(tx.error || new Error("存储操作中断"));
      });
      const result = Promise.resolve().then(() => work(tx.objectStore("reports"), tx.objectStore("settings")))
        .catch(error => { try { tx.abort(); } catch (_) {} throw error; });
      return (await Promise.all([result, done]))[0];
    }
    try {
      await transact("readwrite", async (reports, settings) => {
        if (await request(settings.get("initialized"))) return;
        if (legacyReport && legacyReport.title && Array.isArray(legacyReport.sections)) {
          reports.add({ ...legacyReport, id: "report-legacy", savedAt: Date.parse(legacyReport.today) || 0 });
        }
        settings.put(Array.isArray(legacyQueue) && legacyQueue.includes(sampleId) ? [sampleId] : [], "queue");
        settings.put(true, "initialized");
      });
    } catch (error) { db.close(); throw error; }
    return {
      async snapshot() {
        return transact("readonly", async (reports, settings) => {
          const [all, ids] = await Promise.all([request(reports.getAll()), request(settings.get("queue"))]);
          all.sort((a, b) => b.savedAt - a.savedAt || b.id.localeCompare(a.id));
          return { reports: all, queue: ids };
        });
      },
      add(report) {
        return transact("readwrite", reports => request(reports.add(report)));
      },
      remove(id) {
        return transact("readwrite", async (reports, settings) => {
          const ids = await request(settings.get("queue"));
          reports.delete(id);
          settings.put(ids.filter(key => key !== id), "queue");
        });
      },
      toggle(id) {
        return transact("readwrite", async (reports, settings) => {
          if (id !== sampleId && !await request(reports.count(id))) return;
          const ids = await request(settings.get("queue"));
          settings.put(ids.includes(id) ? ids.filter(key => key !== id) : [...ids,id], "queue");
        });
      },
      move(id, target, after) {
        return transact("readwrite", async (_, settings) => {
          const ids = await request(settings.get("queue"));
          if (id === target || !ids.includes(id) || !ids.includes(target)) return;
          const next = ids.filter(key => key !== id);
          next.splice(next.indexOf(target) + (after ? 1 : 0), 0, id);
          settings.put(next, "queue");
        });
      }
    };
  }
  return { open };
})();
