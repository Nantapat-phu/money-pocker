/** Marks an English sentence for translation where `t` cannot be called. */
export const msg = <T extends string>(text: T) => text
export type Params = Record<string, string | number>

/** Puts the values in a sentence. */
export const fill = (text: string, params: Params = {}) => text.replace(/\{(\w+)\}/g, (whole, name: string) => String(params[name] ?? whole))

/** A rule said no. The message is English and is translated where it is shown. */
export class RuleError extends Error {
  constructor(
    message: string,
    readonly params: Params = {},
    /** The form field it is about. */
    public field?: string,
  ) {
    super(message)
  }
}
export function refuseIf(condition: boolean, message: string, params?: Params, field?: string) {
  if (condition) throw new RuleError(message, params, field)
}
