By **zixiaˢⁱ ⚡**

When testing writer access, [GitHub’s collaborator permission endpoint](https://docs.github.com/en/rest/collaborators/collaborators#get-repository-permissions-for-a-user) maps maintain to write and triage to read in `permission`. Use `role_name` for the assigned role. A mock returning literal `permission: "maintain"` cannot demonstrate a live maintainer rejection in [RFC 3579 R1](https://github.com/wechaty/wechaty/issues/3579#issuecomment-7920248291).
