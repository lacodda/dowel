/*
 * What the snapshot builder exports for its gate - a declaration for the reason
 * `build-llms.d.ts` gives.
 */
declare module '*/build-snapshots.mjs' {
  export function firstReleases(tags: readonly string[]): [snapshot: string, tag: string][]
  export function pinned(text: string, snapshot: string): string
  export function snapshots(root?: string): Generator<[path: string, text: string]>
}
