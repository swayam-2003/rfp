export const WorkspaceCollections = {
  rfps: 'rfps',
  access: 'access',
  library: 'library',
  facts: 'facts',
  sources: 'sources',
  asks: 'asks',
  team: 'team',
  teams: 'teams',
  reviews: 'reviews',
  media: 'media',
  gaps: 'gaps',
  summaries: 'summaries',
  certs: 'certs',
  verticals: 'verticals',
  settings: 'settings',
} as const;

export function requirementsCollectionPath(rfpId: string): string {
  return `rfps/${rfpId}/reqs`;
}

export function rfpFilesCollectionPath(rfpId: string): string {
  return `rfps/${rfpId}/files`;
}

export function auditCollectionPath(userId: string): string {
  return `audit/${userId}`;
}