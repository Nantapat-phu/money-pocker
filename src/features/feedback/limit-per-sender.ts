const DAY = 86_400_000

/** Lets each sender through a few times in 24 hours. It lives in memory, so nothing about a visitor is saved. The limit that always holds is in the database. */
export function limitPerSender(most: number) {
  const sent = new Map<string, number[]>()
  return (sender: string, now: number) => {
    for (const [who, times] of sent) if (times.at(-1)! <= now - DAY) sent.delete(who)
    const recent = (sent.get(sender) ?? []).filter((time) => time > now - DAY)
    if (recent.length >= most) return false
    sent.set(sender, [...recent, now])
    return true
  }
}
