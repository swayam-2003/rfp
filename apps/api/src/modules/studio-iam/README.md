# Studio IAM

Document-store User Administration for XpediOo RFP Studio (roles, people, access matrix).

## Layout

| Piece | Location | Role |
|---|---|---|
| DTOs | `dto/patch-access-config.dto.ts` | Request validation |
| Seed allowlist | `studio-people.seed.ts` | Swayam / Jay / Madhu / Guna / Alameen |
| Member assign/revoke | `studio-member.service.ts` | App service |
| Runtime permissions | `../workspace/access/*` | Catalog, guard, AccessConfigService |
| People roster | `../workspace/users/team-directory.service.ts` | Assignments → People |

`StudioIamModule` is a facade package. Providers stay on `WorkspaceModule` so document-store DI stays single-homed (dependency inversion via `DocumentRecordRepository`).
