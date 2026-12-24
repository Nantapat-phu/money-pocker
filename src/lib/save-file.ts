/** Gives a file that was made on this device to the user, as a download. */
export function saveFile(file: Blob, name: string) {
  const link = Object.assign(document.createElement('a'), { href: URL.createObjectURL(file), download: name })
  link.click()
  // some browsers read it a moment after the press
  setTimeout(() => URL.revokeObjectURL(link.href), 60_000)
}

/** One after another, because some browsers keep only one of the downloads that start together. */
export async function saveFiles(files: File[]) {
  for (const [i, file] of files.entries()) {
    if (i) await new Promise((resolve) => setTimeout(resolve, 400))
    saveFile(file, file.name)
  }
}
