---
name: Re-registering orphaned artifacts after zip re-import
description: What to do when artifact.toml files exist in artifacts/*/.replit-artifact/ but listArtifacts()/listWorkflows() return empty and WorkflowsRestart says the workflow doesn't exist.
---

# Symptom

A pnpm-workspace project was re-imported (e.g. from a zip snapshot of a previous Replit project). The files under `artifacts/<slug>/.replit-artifact/artifact.toml` are present and look complete (valid `id`, services, dev commands), but:
- `listArtifacts()` returns `[]`
- `listWorkflows()` returns `[]`
- `WorkflowsRestart({ name: "artifacts/<slug>: <service>" })` fails with "doesn't exist in config"

This happens because artifact/workflow registration lives in platform state, not just the `artifact.toml` file on disk — a zip re-import restores the files but not that platform state.

# Fix

Do not call `createArtifact()` (it refuses existing slugs). Instead, round-trip each `artifact.toml` through the validated replace flow, which re-syncs platform registration as a side effect:

1. Copy the existing `artifact.toml` to a sibling `artifact.edit.toml` (no content changes needed).
2. Call `verifyAndReplaceArtifactToml({ tempFilePath, artifactTomlPath })` for each artifact.
3. This re-adds the artifact and its managed workflow(s) — confirmed via automatic_updates ("Added artifact...", "Added workflows...").
4. Then `WorkflowsRestart` works normally with the exact `artifacts/<slug>: <service-name>` names.

**Why:** saves a round of confusion/guessing when workflows silently don't exist despite correct-looking config files on disk.
