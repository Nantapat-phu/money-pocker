/** Gives a file that was made on this device to the user, as a download. */
export function saveFile(file: Blob, name: string) {
  const link = Object.assign(document.createElement('a'), { href: URL.createObjectURL(file), download: name })
  link.click()
  // some browsers read it a moment after the press
  setTimeout(() => URL.revokeObjectURL(link.href), 60_000)
}
