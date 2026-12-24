import Link from 'next/link'
import type { ComponentProps } from 'react'
import { Icon } from './icon'

type Label = { /** What it does and to what, because only an arrow is shown. */ label: string }

/** The arrow at the end of a row. In a row with the class `whole-row` it can be pressed anywhere on it. */
export const RowButton = ({ label, ...button }: Label & ComponentProps<'button'>) => <button type="button" className="row-opener" aria-label={label} {...button}><Icon name="right" /></button>
export const RowLink = ({ label, href }: Label & { href: string }) => <Link className="row-opener" href={href} aria-label={label}><Icon name="right" /></Link>
