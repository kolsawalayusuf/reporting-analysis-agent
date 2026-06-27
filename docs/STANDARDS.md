# Documentation Standards

Version: 0.1  
Status: Draft  
Owner: Product & Engineering  
Last Updated: 2026-06-27  
Review Date: 2026-07-27  
Audience: Product, engineering, operations, and implementation partners

## Purpose

This document defines the documentation standards for the Tea & Buns AI Reporting Command Center and the broader Reporting Analysis Agent documentation set.

## Documentation Philosophy

Documentation is part of the product. It should be clear, durable, easy to review, and useful to future builders who were not present for the original decisions.

Good documentation should:

- Explain why something exists, not only what exists.
- Prefer accuracy over volume.
- Keep implementation details close to the systems they describe.
- Make security, data handling, and operational assumptions explicit.
- Be structured enough to scale without becoming ceremony.

## Markdown Standards

- Use GitHub-flavored Markdown.
- Keep one blank line between headings, paragraphs, lists, and tables.
- Use sentence case for headings unless a product name or proper noun requires otherwise.
- Prefer short paragraphs and plain language.
- Use bullets for peer items and numbered lists for ordered procedures.
- Avoid raw HTML unless Markdown cannot express the required structure.

## Heading Hierarchy

- Use one `#` heading for the document title.
- Use `##` for major sections.
- Use `###` for subsections.
- Use `####` only when a subsection would otherwise become hard to scan.
- Do not skip heading levels.

## File Naming Conventions

- Use lowercase kebab-case for Markdown files.
- Use descriptive names that explain the content.
- Use numbered prefixes only where ordering matters.
- Use `.md` for all Markdown documents.

Examples:

- `product-principles.md`
- `phase-1b-upload-preview.md`
- `001-business-data-isolation.md`

## Version Numbering

Use simple semantic-style document versions:

- `0.x` for drafts and early working documents.
- `1.0` for first approved versions.
- Increment the minor version for meaningful non-breaking updates.
- Increment the major version for substantial structural or policy changes.

## Document Status Values

| Status | Meaning |
| --- | --- |
| Draft | Work in progress and not yet approved. |
| Review | Ready for stakeholder review and comments. |
| Approved | Accepted as the current source of truth. |
| Deprecated | Retained for history, but no longer current. |

## Review Workflow

1. Create or update the document in `Draft` status.
2. Link related documents and decisions.
3. Move to `Review` when the author believes the content is ready.
4. Collect product, engineering, security, or operations review as relevant.
5. Update the revision history.
6. Mark as `Approved` when accepted.
7. Revisit on the document's review date or when a related system changes.

## Cross-Referencing Guidelines

- Use relative links for internal documentation.
- Link to the most specific document or section available.
- Avoid duplicating long content across documents; summarize and link instead.
- When referencing code or migrations, include the exact path.
- When referencing decisions, link to ADRs or decision records.

Examples:

- `[Glossary](glossary.md)`
- `[Database documentation](05-database/)`
- `[ADR template](templates/adr-template.md)`

## Mermaid Diagram Standards

- Use Mermaid only when a diagram improves comprehension.
- Keep diagrams small enough to review in plain text.
- Use descriptive node labels.
- Prefer flowcharts for workflows, sequence diagrams for interactions, and ERDs for schema relationships.
- Do not use diagrams as a substitute for explaining security or data assumptions.

Example:

```mermaid
flowchart TD
  A["User uploads report"] --> B["Private storage"]
  B --> C["Metadata saved"]
  C --> D["Preview generated"]
```

## Table Formatting

- Use tables for compact comparisons, status matrices, field definitions, and decision summaries.
- Keep column names short.
- Align all table rows with the same number of columns.
- Avoid very wide tables; split them into sections when needed.

Example:

| Field | Required | Notes |
| --- | --- | --- |
| `business_id` | Yes | Supports business-level isolation. |
| `uploaded_by` | Yes | References the authenticated user. |

## Code Block Formatting

- Use fenced code blocks with a language identifier when possible.
- Use `text` for logs, terminal output, or non-language snippets.
- Do not include secrets in examples.
- Prefer realistic placeholder names over fake credentials.

Examples:

```sql
select id, name
from public.businesses;
```

```text
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
```

## Documentation Lifecycle

Documents should move through a clear lifecycle:

1. Drafted when a feature, decision, or process begins.
2. Reviewed before being treated as guidance.
3. Approved when it becomes the current source of truth.
4. Updated when the product, implementation, or operating model changes.
5. Deprecated when replaced or no longer relevant.

Every substantial document should include owner, status, version, last updated date, review date, and revision history.
