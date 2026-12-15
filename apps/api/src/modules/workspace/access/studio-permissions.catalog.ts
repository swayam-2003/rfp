/** Ported from Copy studio accessControl.js — roles, permissions, default matrix. */

export const STUDIO_ROLE_IDS = [
  'admin',
  'bid',
  'sales',
  'po',
  'mgmt',
  'viewer',
] as const;

export type StudioRoleId = (typeof STUDIO_ROLE_IDS)[number];

export const STUDIO_PERMISSION_IDS = [
  'rfp.create',
  'rfp.manage',
  'pricing.view',
  'pricing.edit',
  'pricing.approve',
  'answer.draft',
  'answer.edit',
  'answer.approve',
  'assign',
  'export',
  'kb.edit',
  'certs.manage',
  'people.manage',
  'gaps.view',
  'gaps.edit',
  'summary.view',
  'settings.manage',
] as const;

export type StudioPermissionId = (typeof STUDIO_PERMISSION_IDS)[number];

export type StudioPermDef = {
  id: StudioPermissionId;
  label: string;
  description: string;
};

export type StudioRoleDef = {
  id: StudioRoleId;
  label: string;
  description: string;
};

export const STUDIO_PERMS: StudioPermDef[] = [
  {
    id: 'rfp.create',
    label: 'Create RFPs',
    description: 'Drop new RFP files and set up the workspace',
  },
  {
    id: 'rfp.manage',
    label: 'Qualify and manage RFPs',
    description:
      'Edit the RFP card and deal context, Go / No-Go, delete RFPs',
  },
  {
    id: 'pricing.view',
    label: 'See pricing',
    description: 'Costs, discounts and commercial terms on the Review step',
  },
  {
    id: 'pricing.edit',
    label: 'Pricing and commercials',
    description:
      'Price lines, licensing, AMC / ATS and discounts within the limit',
  },
  {
    id: 'pricing.approve',
    label: 'Approve discounts above the limit',
    description: 'Only Sales and Admins can hold this',
  },
  {
    id: 'answer.draft',
    label: 'Use AI drafting',
    description: 'Draft, redraft, rewrite and combine answers with AI',
  },
  {
    id: 'answer.edit',
    label: 'Edit answers',
    description: 'Change answer text, compliance, notes and attached images',
  },
  {
    id: 'answer.approve',
    label: 'Approve answers',
    description: 'Approve answers and sign off the RFP',
  },
  {
    id: 'assign',
    label: 'Assign and remind',
    description:
      'Ask product owners or teams, set due dates, send reminders',
  },
  {
    id: 'export',
    label: 'Export and submit',
    description:
      'Download files, write stakeholder emails, record the outcome',
  },
  {
    id: 'kb.edit',
    label: 'Edit the Knowledge hub',
    description:
      'Approved facts, answer library, documents, diagrams and images',
  },
  {
    id: 'certs.manage',
    label: 'Manage certificates',
    description: 'Add, renew and remove certificates',
  },
  {
    id: 'people.manage',
    label: 'Manage people and teams',
    description: 'Add people, build teams and choose team leads',
  },
  {
    id: 'gaps.view',
    label: 'See product gaps',
    description:
      'Internal Planned / Under consideration tags, the Product gaps list and the gap box in summaries. Never Sales.',
  },
  {
    id: 'gaps.edit',
    label: 'Tag product gaps',
    description:
      'Mark answers as Planned or Under consideration and update their status with product',
  },
  {
    id: 'summary.view',
    label: 'See executive summaries',
    description: 'One-page RFP summaries and the Leadership overview',
  },
  {
    id: 'settings.manage',
    label: 'Change studio settings',
    description: 'Company details, assignment and alert settings',
  },
];

export const STUDIO_ROLES: StudioRoleDef[] = [
  {
    id: 'admin',
    label: 'Admin',
    description: 'Everything, including roles and access',
  },
  {
    id: 'bid',
    label: 'Bid manager',
    description: 'Runs RFPs end to end',
  },
  {
    id: 'sales',
    label: 'Sales',
    description: 'Pricing, licensing, AMC, terms and discounts',
  },
  {
    id: 'po',
    label: 'Product owner',
    description: 'Replies to questions assigned to them',
  },
  {
    id: 'mgmt',
    label: 'Top management',
    description: 'Leadership view of every RFP. Admin chooses read, edit or both',
  },
  {
    id: 'viewer',
    label: 'Viewer',
    description: 'Can look, cannot change anything',
  },
];

export type PermissionMatrix = Record<
  Exclude<StudioRoleId, 'admin'>,
  Partial<Record<StudioPermissionId, boolean>>
>;

export const DEFAULT_MATRIX: PermissionMatrix = {
  bid: {
    'rfp.create': true,
    'rfp.manage': true,
    'answer.draft': true,
    'answer.edit': true,
    'answer.approve': true,
    assign: true,
    export: true,
    'kb.edit': true,
    'certs.manage': true,
    'people.manage': true,
    'settings.manage': false,
    'pricing.view': true,
    'pricing.edit': true,
    'pricing.approve': false,
    'gaps.view': true,
    'gaps.edit': true,
    'summary.view': true,
  },
  sales: {
    'rfp.create': false,
    'rfp.manage': false,
    'answer.draft': false,
    'answer.edit': true,
    'answer.approve': false,
    assign: true,
    export: true,
    'kb.edit': false,
    'certs.manage': false,
    'people.manage': false,
    'settings.manage': false,
    'pricing.view': true,
    'pricing.edit': true,
    'pricing.approve': true,
    'gaps.view': false,
    'gaps.edit': false,
    'summary.view': true,
  },
  po: {
    'rfp.create': false,
    'rfp.manage': false,
    'answer.draft': false,
    'answer.edit': false,
    'answer.approve': false,
    assign: false,
    export: false,
    'kb.edit': true,
    'certs.manage': false,
    'people.manage': false,
    'settings.manage': false,
    'pricing.view': false,
    'pricing.edit': false,
    'pricing.approve': false,
    'gaps.view': true,
    'gaps.edit': true,
    'summary.view': false,
  },
  mgmt: {
    'rfp.create': false,
    'rfp.manage': true,
    'answer.draft': true,
    'answer.edit': true,
    'answer.approve': true,
    assign: true,
    export: true,
    'kb.edit': false,
    'certs.manage': false,
    'people.manage': false,
    'settings.manage': false,
    'pricing.view': true,
    'pricing.edit': false,
    'pricing.approve': false,
    'gaps.view': true,
    'gaps.edit': true,
    'summary.view': true,
  },
  viewer: {},
};

/** Permissions considered "read" for Top management mgmtMode. */
export const MGMT_READ_PERMS: StudioPermissionId[] = [
  'pricing.view',
  'gaps.view',
  'summary.view',
];

export type MgmtMode = 'read' | 'edit' | 'both';
export type TeamMode = 'lead' | 'all';

export type AccessConfigData = {
  defaultRole?: StudioRoleId;
  members?: Record<string, StudioRoleId>;
  matrix?: Partial<
    Record<Exclude<StudioRoleId, 'admin'>, Partial<Record<StudioPermissionId, boolean>>>
  >;
  mgmtMode?: MgmtMode;
  teamMode?: TeamMode;
  certDays?: number[];
  ownerUserId?: string;
};

export function roleLabel(id: StudioRoleId): string {
  return STUDIO_ROLES.find((r) => r.id === id)?.label ?? id;
}

export function isStudioRoleId(value: string): value is StudioRoleId {
  return (STUDIO_ROLE_IDS as readonly string[]).includes(value);
}

export function isStudioPermissionId(value: string): value is StudioPermissionId {
  return (STUDIO_PERMISSION_IDS as readonly string[]).includes(value);
}

/** Cells that must stay off in the matrix UI / API. */
export function isMatrixCellLocked(
  role: StudioRoleId,
  perm: StudioPermissionId,
): boolean {
  if (role === 'admin' || role === 'viewer') return true;
  if (perm === 'settings.manage') return true;
  if (perm === 'pricing.approve' && role !== 'sales') return true;
  if (role === 'sales' && (perm === 'gaps.view' || perm === 'gaps.edit')) {
    return true;
  }
  return false;
}

export function collectionWritePermission(
  collectionPath: string,
): StudioPermissionId | null {
  if (collectionPath === 'access') return 'settings.manage';
  if (collectionPath === 'settings') return 'settings.manage';
  if (/^rfps\/[^/]+\/reqs$/.test(collectionPath)) return 'answer.edit';
  if (collectionPath === 'rfps' || collectionPath.startsWith('rfps/')) {
    return 'rfp.manage';
  }
  if (
    collectionPath === 'facts' ||
    collectionPath === 'library' ||
    collectionPath === 'sources' ||
    collectionPath === 'media'
  ) {
    return 'kb.edit';
  }
  if (collectionPath === 'certs') return 'certs.manage';
  if (collectionPath === 'team' || collectionPath === 'teams') {
    return 'people.manage';
  }
  if (collectionPath === 'gaps') return 'gaps.edit';
  if (collectionPath === 'summaries') return 'summary.view';
  if (collectionPath === 'asks') return 'assign';
  if (collectionPath === 'verticals') return 'settings.manage';
  return null;
}
