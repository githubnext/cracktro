/** Cracktro reactive UI core: signals, derived state, batched effects, scoped lifetimes, and linear-time DOM reconciliation. */

export interface State<T> {
  /** Read current value and subscribe the active effect or derived computation. */
  get(): T;
  /** Read current value without subscribing the active effect. */
  peek(): T;
  /** Replace current value (or apply an updater function) and flush subscribers if changed (`Object.is`). */
  set(next: T | ((prev: T) => T)): T;
  /** Apply an updater function to the current value and flush subscribers if changed (`Object.is`). */
  update(updater: (prev: T) => T): T;
  /** Subscribe a listener immediately and on subsequent updates; returns an unsubscribe function. */
  subscribe(listener: (value: T) => void): () => void;
}

export interface Derived<T> {
  /** Read memoized derived value and subscribe the active effect or derived computation. */
  get(): T;
  /** Read memoized derived value without subscribing the active effect. */
  peek(): T;
  /** Subscribe a listener immediately and on subsequent changes; returns an unsubscribe function. */
  subscribe(listener: (value: T) => void): () => void;
  /** Stop recomputing this derived signal and release upstream subscriptions. */
  dispose(): void;
}

export interface EffectOptions {
  /** Internal priority flag: computed effects flush before regular effects. */
  computed?: boolean;
  /** Optional AbortSignal that automatically stops the effect and runs cleanups on abort. */
  signal?: AbortSignal;
}

export interface EffectHandle {
  /** Re-execute the effect immediately. */
  run(): void;
  /** Stop future runs and execute registered cleanups. */
  stop(): void;
}

export interface ScopeOptions {
  /** Optional parent AbortSignal; aborting the parent disposes this scope. */
  signal?: AbortSignal;
}

export interface Scope {
  readonly signal: AbortSignal;
  effect(fn: () => void | (() => void), options?: Omit<EffectOptions, "signal">): EffectHandle;
  derived<T>(compute: () => T): Derived<T>;
  render(root: Element | DocumentFragment | ShadowRoot, update: () => Child, options?: Omit<EffectOptions, "signal">): EffectHandle;
  dispose(): void;
}

export type ClassValue = string | false | null | undefined | ClassValue[] | Record<string, unknown>;
export type Ref<T extends Element = Element> = ((el: T) => void) | { current: T | null };
export type Child = Node | string | number | boolean | null | undefined | Child[];

export interface DomProps<T extends Element = Element> {
  key?: string | number;
  ref?: Ref<T>;
  class?: ClassValue;
  className?: ClassValue;
  style?: string | Record<string, string | number | false | null | undefined>;
  dataset?: Record<string, string | number | boolean | null | undefined>;
  [prop: string]: any;
}

export interface DomBuilderOptions {
  doc?: Document;
  transformClass?: ((className: string) => string) | null;
  markElement?: (<T extends Element>(el: T) => T) | null;
}

export interface DomBuilders {
  h<K extends keyof HTMLElementTagNameMap>(tag: K, props?: DomProps<HTMLElementTagNameMap[K]> | null, ...children: Child[]): HTMLElementTagNameMap[K];
  h<K extends keyof SVGElementTagNameMap>(tag: K, props?: DomProps<SVGElementTagNameMap[K]> | null, ...children: Child[]): SVGElementTagNameMap[K];
  h(tag: string, props?: DomProps | null, ...children: Child[]): HTMLElement | SVGElement;
  svg<K extends keyof SVGElementTagNameMap>(tag: K, props?: DomProps<SVGElementTagNameMap[K]> | null, ...children: Child[]): SVGElementTagNameMap[K];
  svg(tag: string, props?: DomProps<SVGElement> | null, ...children: Child[]): SVGElement;
  fragment(...children: Child[]): DocumentFragment;
  span(props?: DomProps<HTMLSpanElement> | null, ...children: Child[]): HTMLSpanElement;
  button(props?: DomProps<HTMLButtonElement> | null, ...children: Child[]): HTMLButtonElement;
  /** Mount and preserve an existing live DOM node inside a reconciled render tree without recreating or detaching it. */
  slot(liveNode: Node): Comment;
}

export interface Runtime extends DomBuilders {
  state<T>(initialValue: T): State<T>;
  derived<T>(compute: () => T, options?: Pick<EffectOptions, "signal">): Derived<T>;
  effect(fn: () => void | (() => void), options?: EffectOptions): EffectHandle;
  batch<T>(fn: () => T): T;
  untracked<T>(fn: () => T): T;
  onCleanup(cleanup: () => void): void;
  render(root: Element | DocumentFragment | ShadowRoot, update: () => Child, options?: Pick<EffectOptions, "signal">): EffectHandle;
  reconcileChildren(currentParent: Node, desiredParent: Node): void;
  syncDomProperties(current: Element, desired: Element): void;
  createDomBuilder(options?: DomBuilderOptions): DomBuilders;
  createScope(options?: ScopeOptions): Scope;
  keyed<T>(items: Iterable<T> | null | undefined, renderItem: (item: T, index: number) => Node | null | undefined | false, keyFn?: (item: T, index: number) => string | number): Node[];
  injectStyleOnce(id: string, cssText: string, target?: Element | ShadowRoot | DocumentFragment): HTMLStyleElement;
}

export function createReactiveRuntime(): Runtime;
export const reactive: Runtime;
export function state<T>(initialValue: T): State<T>;
export function derived<T>(compute: () => T, options?: Pick<EffectOptions, "signal">): Derived<T>;
export function effect(fn: () => void | (() => void), options?: EffectOptions): EffectHandle;
export function batch<T>(fn: () => T): T;
export function untracked<T>(fn: () => T): T;
export function onCleanup(cleanup: () => void): void;
export function render(root: Element | DocumentFragment | ShadowRoot, update: () => Child, options?: Pick<EffectOptions, "signal">): EffectHandle;
export function reconcileChildren(currentParent: Node, desiredParent: Node): void;
export function syncDomProperties(current: Element, desired: Element): void;
export function createDomBuilder(options?: DomBuilderOptions): DomBuilders;
export function createScope(options?: ScopeOptions): Scope;
export function keyed<T>(items: Iterable<T> | null | undefined, renderItem: (item: T, index: number) => Node | null | undefined | false, keyFn?: (item: T, index: number) => string | number): Node[];
export function injectStyleOnce(id: string, cssText: string, target?: Element | ShadowRoot | DocumentFragment): HTMLStyleElement;
export const h: DomBuilders["h"];
export const svg: DomBuilders["svg"];
export const fragment: DomBuilders["fragment"];
export const span: DomBuilders["span"];
export const button: DomBuilders["button"];
export const slot: DomBuilders["slot"];
export default reactive;

declare global {
  namespace CracktroReactive {
    type State<T> = import("./reactive.js").State<T>;
    type Derived<T> = import("./reactive.js").Derived<T>;
    type EffectOptions = import("./reactive.js").EffectOptions;
    type EffectHandle = import("./reactive.js").EffectHandle;
    type ScopeOptions = import("./reactive.js").ScopeOptions;
    type Scope = import("./reactive.js").Scope;
    type ClassValue = import("./reactive.js").ClassValue;
    type Ref<T extends Element = Element> = import("./reactive.js").Ref<T>;
    type Child = import("./reactive.js").Child;
    type DomProps<T extends Element = Element> = import("./reactive.js").DomProps<T>;
    type DomBuilderOptions = import("./reactive.js").DomBuilderOptions;
    type DomBuilders = import("./reactive.js").DomBuilders;
    type Runtime = import("./reactive.js").Runtime;
  }
}
