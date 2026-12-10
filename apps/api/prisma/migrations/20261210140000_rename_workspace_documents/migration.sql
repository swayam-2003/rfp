-- Align table names with WorkspaceDocument / WorkspaceBlob models.
ALTER TABLE IF EXISTS "StudioDocument" RENAME TO "WorkspaceDocument";
ALTER TABLE IF EXISTS "StudioBlob" RENAME TO "WorkspaceBlob";