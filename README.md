# DocumentViewer

This repository contains a .NET backend, a Next.js admin frontend in `frontend/admin`, and a public documentation frontend in `frontend/client`.

The backend follows the layer layout of the neighboring Tea.ExamPlatform project. Its DDD, Redis, Guard, and ResultPattern framework source projects are included under `backend/src/0.Frameworks/`. IdentityServer and its contracts are excluded. The remaining ASP.NET Core Identity types in the DDD toolkit are separate from IdentityServer.

The backend exposes Admin APIs for users, documents, components, publishing, and navigation. The Admin gateway proxies these routes to the Web API. The My gateway proxies the anonymous, read-only document API at `/api/my/documents/*`.

Build the backend with:

```powershell
dotnet build backend/DocumentViewer.slnx
```

## Run the admin API

1. Start SQL Server and Redis. Set `SqlDatabase__ConnectionString` and the `Redis` settings if the local defaults do not apply. Redis stores revoked access-token IDs until their tokens expire.
2. In the Web API terminal, set `Jwt__SigningKey` to a random secret of at least 32 UTF-8 bytes and `SuperAdmin__Password` to the initial password, meeting the configured Identity password rules. Keep both values in environment variables or configured .NET user secrets; never commit them.
3. Start the Web API and both gateways in separate terminals:

```powershell
dotnet run --project backend/src/5.Presentations/DocumentViewer.WebApi --launch-profile DocumentViewer.Api.Debug
dotnet run --project backend/src/5.Presentations/ApiGateways/DocumentViewer.ApiGateway.Admin --launch-profile DocumentViewer.ApiGateway.Admin.Debug
dotnet run --project backend/src/5.Presentations/ApiGateways/DocumentViewer.ApiGateway.My --launch-profile DocumentViewer.ApiGateway.My.Debug
```

With the Debug launch profiles, open the Web API Swagger UI at `https://localhost:63075/swagger` to switch between Admin and My. Each gateway also has its own Swagger UI: Admin at `https://localhost:63078/swagger` and My at `https://localhost:63071/swagger`. The gateways serve their matching documents at `/swagger/v1/swagger.json` by forwarding to the Web API, so start the Web API first. The My document has no operations until a My controller is added.

In Development, the Web API applies EF Core migrations on startup. In every environment, startup seeds the `SuperAdmin` role and `superadmin` user if they are missing. Subsequent starts do not change the password. A configured user that already exists without the role causes startup to fail, avoiding an accidental privilege grant. For production, apply reviewed migrations during deployment and start one API instance to seed before scaling out.

The Debug launch profile does not apply migrations automatically. Before opening Documents with that profile, apply the schema from the `backend` directory:

```powershell
dotnet ef database update --project src/3.Infrastructures/DocumentViewer.Infrastructure.Sql --startup-project src/5.Presentations/DocumentViewer.WebApi --context DocumentViewerIdentityDbContext
```

Send a JSON body to `https://localhost:63078/api/admin/users/login`:

```json
{ "userName": "superadmin", "password": "<configured password>" }
```

The request middleware also accepts its usual `{ "data": { ... }, "context": "..." }` wrapper. The response middleware wraps the token response in its standard `data` envelope. Failed credentials return HTTP 401, while account lockout follows the Identity settings. The access token expires after `Jwt:AccessTokenLifetimeMinutes` (60 by default); there is no refresh token endpoint.

To sign out, send `POST https://localhost:63078/api/admin/users/logout` with `Authorization: Bearer <access token>`. A successful response has `data.signedOut: true`. The current token is then rejected by the Web API; other sessions remain signed in.

Set `Jwt__Issuer`, `Jwt__Audience`, and `Jwt__AccessTokenLifetimeMinutes` to override their defaults. The gateway's local downstream host and port are in each gateway's `ocelot.json`; update them for deployment.

## Run the frontends

The login page is based on `docviewer-login-editable.svg`. It uses shadcn/ui components, local form state, a typed API client, and the backend's request and response envelopes. The backend authenticates with a username, so the form uses `Username` in place of the reference image's email field.

```powershell
cd frontend
Copy-Item admin/.env.example admin/.env.local
Copy-Item client/.env.example client/.env.local
npm install
npm run dev -w admin
npm run dev -w client
```

Open `http://localhost:3000/login` for the admin and `http://localhost:3001` for the public client. The client offers Light and Dark themes, defaults to the browser's color preference, and saves the user's choice locally. The admin preview uses the same theme choice. The admin's `API_BASE_URL` points to the Admin gateway (`http://localhost:63079`); the client's points to the My gateway (`http://localhost:63076`). Each Next.js app proxies `/backend/*` through its gateway on the same origin. Start the Web API and matching gateway first.

Successful login stores the access token in local storage when **Remember me** is checked, or session storage otherwise. The dashboard displays the admin layout with a responsive sidebar and navbar; its feature cards are placeholders for future admin tools. Missing or expired sessions redirect to login, while signed-in users are redirected from login to the dashboard. Sign out calls the API to revoke the current token before clearing the browser session. The backend currently has no refresh token endpoint.

## Manage documents and navigation

Open `/documents` in the admin frontend. Create a document, add and reorder components, publish it, then use the Navigation tab to create groups, document links, and external links. The editor supports all 13 domain component types. Image, file, video, and embed components accept URLs; this feature does not upload files. The **Preview** button opens the current draft with the same document renderer used by the client. Publishing saves a snapshot of the current title, slug, description, and components for the public client; later draft edits remain private until the next publication. Version history still stores metadata only. Archiving a document hides its navigation links and prevents further editing or publication.

The public endpoints are `GET /api/my/documents/navigation` and `GET /api/my/documents/{slug}` through the My gateway. Both allow anonymous requests. The navigation endpoint excludes hidden items, children of hidden groups, drafts, and archived documents. A document also requires a visible navigation link to be publicly accessible. On startup, older published documents without unpublished changes receive a snapshot from their current content. Older documents with unpublished changes require publication once before they appear in the client, since their original published content was not stored.

On startup, the backend seeds an English `documentviewer-guide` document, a navigation group and link, and examples of all 13 component types. The example appears at `http://localhost:3001/documentviewer-guide`. The seed upgrades the original untouched Persian sample once, while preserving documents with admin edits on later starts. The public client and its admin preview use an English, left-to-right layout.

The Admin API routes are `/api/admin/documents` and `/api/admin/navigation`. They use the same authenticated request and response envelopes as the user APIs. Slugs and publication version numbers have unique SQL indexes; publication and archive changes are transactional.

# RAG ingestion

The admin panel has a **RAG** page with an ingestion pipeline. It reads only published document snapshots from SQL Server, converts supported document components to text, and writes embeddings to Qdrant. Each point includes document ID, published version, title, slug, URL, heading, component IDs, navigation paths/IDs, and the chunk text. Drafts and archived documents are excluded.

Configure `Qdrant:Url` (default `http://localhost:6333`) and optionally `Qdrant:ApiKey`. For OpenAI embeddings, set `OpenAI:ApiKey` or the `OPENAI_API_KEY` environment variable. For Ollama, start its server, pull the chosen embedding model, and select **Ollama** in the admin RAG page. The default Ollama endpoint is `http://localhost:11434`; the embedding API base URL can be overridden in the admin page. Never put provider keys in the admin form.

Embedding generation uses `Microsoft.Extensions.AI`'s `IEmbeddingGenerator<string, Embedding<float>>`. The OpenAI adapter is supplied by `Microsoft.Extensions.AI.OpenAI`; OllamaSharp supplies the Ollama adapter. Both providers use the same batch generation path, while Qdrant writes remain in the ingestion service.

Run the EF migrations before using ingestion in non-development environments. Development startup applies migrations automatically. Save ingestion settings, then click **Start ingestion**. The job runs in the API process and the page polls its progress. A new Qdrant collection is created per run; `RagConfiguration.ActiveCollection` changes only after all points are written, so a failed run leaves the prior collection active. Old collections are retained for rollback and can be removed manually after checking the active name. Restarting the API during a run interrupts the job; start it again to rebuild.

Run ingestion again after publishing, archiving, or changing navigation if those changes should appear in the index. The collection named by `ActiveCollection` is the one the future retrieval service should query.

Chunking methods: **section headings** groups consecutive components under a heading, **paragraphs** splits each component by blank lines, and **fixed size** uses overlapping character windows. Size and overlap are character counts. The retrieval and generation tab is reserved for the next implementation step.
