import { z } from 'zod';
import type { ExtractedRequirement, RequirementSource } from './document-unit';
import type { SectionChunk } from './section-chunks.util';

export const understandingSchema = z.object({
  procurement_objective: z.string().optional().default(''),
  business_context: z.string().optional().default(''),
  scope_of_work: z.string().optional().default(''),
  products_platforms_services: z.array(z.string()).optional().default([]),
  identified_domains: z.array(z.string()).optional().default([]),
  solution_areas: z.array(z.string()).optional().default([]),
  major_modules: z.array(z.string()).optional().default([]),
  deployment_expectations: z.string().optional().default(''),
  technical_scope: z.string().optional().default(''),
});

export const rawReqSchema = z.object({
  original_reference: z.string().nullable().optional(),
  title: z.string().optional().default(''),
  requirement_text: z.string(),
  requirement_type: z.string().optional().default(''),
  technical_category: z.string().optional().default(''),
  domain: z.array(z.string()).optional().default([]),
  solution_area: z.array(z.string()).optional().default([]),
  priority: z.string().optional().default('unknown'),
  mandatory: z.boolean().nullable().optional(),
  explicit_or_inferred: z.string().optional().default('explicit'),
  sub_requirements: z.array(z.string()).optional().default([]),
  bucket: z.string().optional().default('technical'),
  confidence: z.number().optional().default(0.6),
  source_excerpt: z.string().optional().default(''),
});

export const extractChunkSchema = z
  .object({ requirements: z.array(rawReqSchema).optional() })
  .passthrough();

export function toExtractedRequirement(
  raw: z.infer<typeof rawReqSchema>,
  index: number,
  chunk: SectionChunk,
): ExtractedRequirement {
  const source: RequirementSource = {
    file: chunk.file,
    page: chunk.pageStart,
    sheet: chunk.sheets[0] ?? null,
    section: chunk.section,
    subsection: '',
    table: '',
    row_or_location:
      chunk.pageStart != null
        ? `pages ${chunk.pageStart}-${chunk.pageEnd ?? chunk.pageStart}`
        : chunk.sheets.join(',') || '',
    source_excerpt: (raw.source_excerpt || raw.requirement_text).slice(0, 400),
  };
  const ref = raw.original_reference?.trim() || null;
  return {
    id: `REQ-${String(index + 1).padStart(4, '0')}`,
    original_reference: ref,
    title: raw.title?.trim() || raw.requirement_text.slice(0, 80),
    requirement_text: raw.requirement_text.trim(),
    requirement_type: raw.requirement_type,
    technical_category: raw.technical_category,
    domain: raw.domain ?? [],
    solution_area: raw.solution_area ?? [],
    priority: raw.priority === 'high' || raw.priority === 'low' || raw.priority === 'medium'
      ? raw.priority
      : 'unknown',
    mandatory: raw.mandatory ?? null,
    explicit_or_inferred:
      raw.explicit_or_inferred === 'inferred' ? 'inferred' : 'explicit',
    sub_requirements: raw.sub_requirements ?? [],
    source,
    confidence: raw.confidence ?? 0.6,
    validation_status: 'pending',
    bucket: (raw.bucket || 'technical').toLowerCase(),
  };
}