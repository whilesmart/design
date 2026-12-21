// segmentFor returns the option a radio-group key press moves to, wrapping at both ends, or null for other keys.
export function segmentFor(keys: readonly string[], current: string, key: string): string | null {
  if (!keys.length) return null
  const at = Math.max(0, keys.indexOf(current))
  let next: number
  switch (key) {
    case 'ArrowRight':
    case 'ArrowDown': next = (at + 1) % keys.length; break
    case 'ArrowLeft':
    case 'ArrowUp': next = (at - 1 + keys.length) % keys.length; break
    case 'Home': next = 0; break
    case 'End': next = keys.length - 1; break
    default: return null
  }
  return keys[next] ?? null
}
