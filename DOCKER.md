# Storefront container

From this repository:

```powershell
docker build -t dharmik-foods-storefront:release .
docker run --rm -p 127.0.0.1:3000:3000 --env-file .env.local --env API_URL=http://host.docker.internal:8000 dharmik-foods-storefront:release
```

`host.docker.internal` reaches a backend running on your Docker Desktop host. In a container network or Azure, set `API_URL` to the backend's network URL instead. It is server-side runtime configuration. No backend credentials are needed during the image build. The allowlisted Docker context excludes local environment files.

The image uses Next.js standalone output, runs as the non-root `node` user and listens on `0.0.0.0:3000`. Optional `PORT` changes the listener. Probe `/api/health`; it checks process liveness, not database readiness. Use HTTPS for production secure cookies. Bquile chat remains included in the app.

For Azure Container Apps, use HTTPS external ingress with target port 3000, runtime `API_URL=https://<backend-internal-FQDN>`, and configure HTTP startup/readiness/liveness probes on `/api/health`. Use ACR managed-identity image pulls and runtime secret storage for any future private settings. Never place a warehouse access key in this app. Local `npm run build` remains unchanged; the Docker build alone sets `NEXT_OUTPUT=standalone`.
