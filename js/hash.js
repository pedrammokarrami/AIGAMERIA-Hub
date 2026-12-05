/* Shared string hash (FNV-1a), used to seed a world for a custom title so the
   same title always resolves to the same photographic family. */

export function hash(str) {
  let h = 2166136261;
  const s = String(str || '');
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}
