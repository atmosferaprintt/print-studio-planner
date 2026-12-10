import { API_URL, clone, mergeProjects, validateProject, defaultProject } from "./model.js?v=20261210-1";
const CACHE = "print-studio-cache-v1";
const KEY = "print-studio-key-v1";
export class ProjectSync extends EventTarget {
  constructor() {
    super();
    this.revision = 0;
    this.base = defaultProject();
    this.state = clone(this.base);
    this.key = "";
    this.status = "loading";
    this.dirty = false;
    this.inflight = false;
    this.paused = false;
    this.changeId = 0;
    this.pendingConflict = null;
    this.editor = "Участник";
    this.lastSaved = "";
    this.pollTimer = null;
  }
  emit(type, detail = {}) {
    this.dispatchEvent(new CustomEvent(type, { detail }));
  }
  setStatus(status, message = "") {
    this.status = status;
    this.message = message;
    this.emit("status", { status, message });
  }
  cache() {
    try {
      localStorage.setItem(
        CACHE,
        JSON.stringify({
          document: this.state,
          base: this.base,
          revision: this.revision,
          dirty: this.dirty,
          lastSaved: this.lastSaved,
        }),
      );
    } catch {
      this.emit("storage-error");
    }
  }
  async init() {
    const fragment = new URLSearchParams(location.hash.slice(1));
    const incoming = fragment.get("key");
    try {
      if (incoming && /^[A-Za-z0-9_-]{43}$/.test(incoming)) {
        // A different project (or the first visit after a local draft) starts from the server copy;
        // the old browser draft is kept aside instead of being merged into the shared project.
        if (incoming !== localStorage.getItem(KEY)) {
          const previous = localStorage.getItem(CACHE);
          if (previous) localStorage.setItem("print-studio-draft-before-link", previous);
          localStorage.removeItem(CACHE);
        }
        localStorage.setItem(KEY, incoming);
      }
      this.key = incoming || localStorage.getItem(KEY) || "";
      this.editor = localStorage.getItem("print-studio-editor") || "Участник";
      const cached = JSON.parse(localStorage.getItem(CACHE) || "null");
      if (cached) {
        this.state = validateProject(cached.document);
        this.base = validateProject(cached.base || cached.document);
        this.revision = cached.revision || 0;
        this.dirty = !!cached.dirty;
        this.lastSaved = cached.lastSaved || "";
      }
    } catch {
      /* A malformed local cache does not prevent opening the shared project. */
    }
    if (incoming) history.replaceState(null, "", location.pathname + location.search);
    if (!this.key) {
      this.setStatus("local", "Локальный черновик");
      return;
    }
    await this.pull();
    this.pollTimer = setInterval(() => this.pull(), 6500);
    window.addEventListener("online", () => this.pull());
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "visible") this.pull();
    });
    if (this.dirty && !this.pendingConflict) this.schedule();
  }
  get busy() {
    return typeof this.isBusy === "function" && this.isBusy();
  }
  changed(next) {
    this.state = next;
    this.dirty = true;
    this.changeId++;
    this.cache();
    this.setStatus(this.key ? "pending" : "local", this.key ? "Есть изменения" : "Сохранено в браузере");
    this.schedule();
  }
  schedule() {
    clearTimeout(this.timer);
    if (this.key && !this.pendingConflict) this.timer = setTimeout(() => this.save(), 850);
  }
  async request(method, body) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 18000);
    try {
      return await fetch(API_URL, {
        method,
        headers: {
          Authorization: "Bearer " + this.key,
          ...(body ? { "Content-Type": "application/json" } : {}),
        },
        body: body ? JSON.stringify(body) : undefined,
        cache: "no-store",
        referrerPolicy: "no-referrer",
        signal: controller.signal,
      });
    } finally {
      clearTimeout(timer);
    }
  }
  async pull() {
    if (!this.key || this.inflight || this.pendingConflict || this.busy) return;
    this.inflight = true;
    try {
      const response = await this.request("GET");
      if (response.status === 401) {
        this.setStatus("locked", "Нужна ссылка проекта");
        return;
      }
      if (!response.ok) throw Error();
      const remote = await response.json();
      if (!remote.document) {
        this.revision = 0;
        this.base = clone(this.state);
        this.dirty = true;
        this.schedule();
        return;
      }
      const document = validateProject(remote.document);
      if (remote.revision !== this.revision) {
        if (this.dirty) {
          const merged = mergeProjects(this.base, this.state, document);
          if (merged.conflicts.length) {
            this.pendingConflict = { remote, merged };
            this.setStatus("conflict", "Нужно сверить изменения");
            this.emit("conflict", { paths: merged.conflicts });
            return;
          }
          this.state = merged.document;
        } else this.state = document;
        this.base = clone(document);
        this.revision = remote.revision;
        this.lastSaved = remote.updatedAt || "";
        this.cache();
        this.emit("remote", { editor: remote.editor });
      }
      this.setStatus(
        this.dirty ? "pending" : "synced",
        this.dirty ? "Есть изменения" : "Изменения сохранены",
      );
      if (this.dirty) this.schedule();
    } catch {
      this.setStatus("offline", "Нет связи · копия в браузере");
    } finally {
      this.inflight = false;
    }
  }
  async save() {
    if (!this.key || !this.dirty || this.pendingConflict) return;
    if (this.inflight) {
      this.schedule();
      return;
    }
    this.inflight = true;
    const sent = clone(this.state),
      change = this.changeId;
    this.setStatus("saving", "Сохраняем…");
    try {
      const res = await this.request("PUT", { revision: this.revision, document: sent, editor: this.editor });
      if (res.status === 409) {
        this.inflight = false;
        await this.pull();
        return;
      }
      if (res.status === 401) {
        this.setStatus("locked", "Нужна ссылка проекта");
        return;
      }
      if (!res.ok) throw Error();
      const result = await res.json();
      this.revision = result.revision;
      this.base = sent;
      this.dirty = this.changeId !== change;
      this.lastSaved = result.updatedAt;
      this.cache();
      this.setStatus(
        this.dirty ? "pending" : "synced",
        this.dirty ? "Есть изменения" : "Изменения сохранены",
      );
      if (this.dirty) this.schedule();
    } catch {
      this.cache();
      this.setStatus("offline", "Нет связи · копия в браузере");
    } finally {
      this.inflight = false;
    }
  }
  resolveConflict(useLocal) {
    const c = this.pendingConflict;
    if (!c) return;
    try {
      localStorage.setItem("print-studio-before-conflict", JSON.stringify(this.state));
    } catch {}
    this.state = useLocal
      ? mergeProjects(this.base, this.state, c.remote.document, true).document
      : validateProject(c.remote.document);
    this.base = clone(c.remote.document);
    this.revision = c.remote.revision;
    this.dirty = useLocal;
    this.pendingConflict = null;
    this.changeId++;
    this.cache();
    this.emit("remote", {});
    this.setStatus(useLocal ? "pending" : "synced");
    if (useLocal) this.schedule();
  }
  setEditor(name) {
    this.editor = name.trim().slice(0, 60) || "Участник";
    try {
      localStorage.setItem("print-studio-editor", this.editor);
    } catch {}
  }
  async connect(value) {
    let key = value.trim();
    try {
      key = new URLSearchParams(new URL(value).hash.slice(1)).get("key") || key;
    } catch {}
    if (!/^[A-Za-z0-9_-]{43}$/.test(key)) throw Error("Нужна полная ссылка общего проекта.");
    if (key !== this.key) {
      try {
        const previous = localStorage.getItem(CACHE);
        if (previous) localStorage.setItem("print-studio-draft-before-link", previous);
      } catch {}
    }
    this.key = key;
    try {
      localStorage.setItem(KEY, key);
    } catch {}
    this.dirty = false;
    this.revision = 0;
    await this.pull();
    if (!this.pollTimer) this.pollTimer = setInterval(() => this.pull(), 6500);
  }
  shareURL() {
    const url = new URL(location.href);
    url.hash = this.key ? "key=" + this.key : "";
    return url.href;
  }
}
