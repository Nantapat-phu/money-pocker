/** Does something for one user after the other. The trouble of one does not stop the others. `work` answers with how many things it did. */
export async function forEveryone<T extends { id: string }>(what: string, people: T[], hasTime: () => boolean, work: (person: T) => Promise<number>) {
  const outcome = { done: 0, failed: 0 }
  for (const person of people) {
    if (!hasTime()) break
    try {
      outcome.done += await work(person)
    } catch (error) {
      // no address and no amounts in the log, and the message of a mail server can hold both
      const { code, responseCode, name } = error as Error & { code?: string; responseCode?: number }
      console.error(`${what} for ${person.id} failed:`, code ?? name, responseCode ?? '')
      outcome.failed += 1
    }
  }
  return outcome
}
