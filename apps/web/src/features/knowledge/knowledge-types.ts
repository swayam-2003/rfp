export type LibraryEntry = {
  id: string
  q?: string
  a?: string
  tags?: string[]
  buyer?: string
  compliance?: string
  reviewed?: string
  section?: string
  createdAt?: number
}

export type FactEntry = {
  id: string
  name?: string
  value?: string
}

export type SourceEntry = {
  id: string
  name?: string
  chars?: number
  restricted?: boolean
  addedAt?: number
  origin?: string
  text?: string
}

export type MediaEntry = {
  id: string
  name?: string
  url?: string
  addedAt?: number
}

export type CertEntry = {
  id: string
  name?: string
  expires?: string
  issuer?: string
}

export type GapEntry = {
  id: string
  title?: string
  status?: string
  note?: string
}
