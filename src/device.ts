const KEY = 'cqi-device-id'
let current = ''

function randomId() {
  // randomUUID exists only on https and localhost, so build the same format by hand elsewhere.
  if (crypto.randomUUID) return crypto.randomUUID()
  const b = crypto.getRandomValues(new Uint8Array(16))
  b[6] = (b[6] & 0x0f) | 0x40
  b[8] = (b[8] & 0x3f) | 0x80
  const hex = [...b].map((n) => n.toString(16).padStart(2, '0')).join('')
  return [hex.slice(0, 8), hex.slice(8, 12), hex.slice(12, 16), hex.slice(16, 20), hex.slice(20)].join('-')
}

/** A random ID kept in this browser. Browsers do not reveal a real hardware ID. */
export function deviceId() {
  if (current) return current
  try {
    current = localStorage.getItem(KEY) ?? ''
    if (!current) localStorage.setItem(KEY, (current = randomId()))
  } catch {
    // Storage is blocked, so the ID lasts only until the page is closed.
    current ||= randomId()
  }
  return current
}
