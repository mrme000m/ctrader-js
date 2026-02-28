/**
 * Minimal, zero-dependency EventEmitter.
 * Works in browsers, Node.js, and Cloudflare Workers.
 */
export class EventEmitter {
  constructor() {
    /** @type {Map<string, Set<Function>>} */
    this._listeners = new Map();
    /** @type {Map<string, Set<Function>>} */
    this._onceListeners = new Map();
  }

  /**
   * Register a persistent listener for `event`.
   * @param {string} event
   * @param {Function} listener
   * @returns {this}
   */
  on(event, listener) {
    if (!this._listeners.has(event)) this._listeners.set(event, new Set());
    this._listeners.get(event).add(listener);
    return this;
  }

  /**
   * Register a one-shot listener for `event`.
   * @param {string} event
   * @param {Function} listener
   * @returns {this}
   */
  once(event, listener) {
    if (!this._onceListeners.has(event)) this._onceListeners.set(event, new Set());
    this._onceListeners.get(event).add(listener);
    return this;
  }

  /**
   * Remove a listener. If no listener is supplied, removes all listeners for the event.
   * @param {string} event
   * @param {Function} [listener]
   * @returns {this}
   */
  off(event, listener) {
    if (!listener) {
      this._listeners.delete(event);
      this._onceListeners.delete(event);
    } else {
      this._listeners.get(event)?.delete(listener);
      this._onceListeners.get(event)?.delete(listener);
    }
    return this;
  }

  /**
   * Emit `event` with optional arguments.
   * @param {string} event
   * @param {...any} args
   */
  emit(event, ...args) {
    this._listeners.get(event)?.forEach(fn => { try { fn(...args); } catch (_) {} });
    const once = this._onceListeners.get(event);
    if (once) {
      once.forEach(fn => { try { fn(...args); } catch (_) {} });
      this._onceListeners.delete(event);
    }
  }

  /**
   * Returns a Promise that resolves on the next `event` emission.
   * @param {string} event
   * @param {number} [timeoutMs]
   * @returns {Promise<any>}
   */
  waitFor(event, timeoutMs = 30_000) {
    return new Promise((resolve, reject) => {
      const timer = timeoutMs > 0
        ? setTimeout(() => {
            this.off(event, handler);
            reject(new Error(`waitFor('${event}') timed out after ${timeoutMs}ms`));
          }, timeoutMs)
        : null;
      const handler = (...args) => {
        if (timer) clearTimeout(timer);
        resolve(args.length === 1 ? args[0] : args);
      };
      this.once(event, handler);
    });
  }
}
