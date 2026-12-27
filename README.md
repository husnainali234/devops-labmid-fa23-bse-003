# Assignment Submission Portal: Containerised CI with Jenkins and Docker

CSC418 DevOps, Lab Final. Husnain, FA23-BSE-003/ATK.

- Repository: https://github.com/husnainali234/devops-labmid-fa23-bse-003
- Docker Hub: [ADD IMAGE URL]
- Midterm notes: [MIDTERM.md](MIDTERM.md)

Built with Node.js and Express. To run without Docker: `npm ci`, `npm start`, `npm test`.

Submissions are stored in `$DATA_DIR/submissions.json`. The portal listens on `0.0.0.0:$PORT` (default 5000).

## Dockerfile method

```bash
docker build -t portal:latest .
docker run -d --name portal-manual -p 5000:5000 -v portal-data:/data portal:latest
docker run --rm portal:latest npm test
```

Persistence check: save a submission at http://localhost:5000, then:

```bash
docker rm -f portal-manual
docker run -d --name portal-manual -p 5000:5000 -v portal-data:/data portal:latest
```

The submission is still listed. Remove this container (`docker rm -f portal-manual`) before using Compose, as both use port 5000.

## Compose method

```bash
docker compose build
docker compose up -d
docker compose run --rm test
docker compose down
docker compose up -d      # submissions are still there
```

`docker compose down` removes containers and the network but keeps the named volume.
`docker compose down -v` also deletes `portal-data`, so **all saved submissions are lost**.
Compose may warn that the volume was not created by Compose if `docker run` created it first. It still uses it.

## Jenkins

Start Jenkins (Docker Desktop must be running):

```bash
docker compose -f jenkins/compose.yaml up -d --build
docker compose -f jenkins/compose.yaml exec jenkins cat /var/jenkins_home/secrets/initialAdminPassword
```

1. Open http://localhost:8080, finish setup.
2. Manage Jenkins, Credentials, Global, Add: *Username with password*, ID `dockerhub`, password = a Docker Hub access token.
3. New Item, Pipeline. Tick **GitHub hook trigger for GITScm polling**. Definition: *Pipeline script from SCM*, Git, repository URL above, branch `*/main`, script path `Jenkinsfile`.
4. Press **Build Now once** so Jenkins reads the Jenkinsfile. Later builds start on push.
5. Run `cloudflared tunnel --url http://localhost:8080` and keep it open.
6. GitHub, Settings, Webhooks: Payload URL `https://<tunnel>/github-webhook/` (keep the last slash), content type `application/json`, push events.

Stages: Docker versions, Build, Test with Docker, Test with Compose, Push image, Deploy, Health check.
A failed test stops the pipeline before Deploy, so the running portal and its volume are untouched.

## Demonstration

1. Push a passing change: `git commit --allow-empty -m "Passing run"` then `git push`.
2. Save a submission at http://localhost:5000.
3. Add a defect: in `app/validation.js`, delete `'reg_no', ` from `REQUIRED_FIELDS`. Commit and push. The build fails and the submission is still shown.
4. `git revert HEAD --no-edit` then `git push`. The build passes and the submission is still there.
5. `docker volume ls` and `docker volume inspect portal-data`.

## Screenshots to submit

- [ ] Webhook delivery (green tick)
- [ ] Passing, failing and corrected Jenkins builds
- [ ] Persistence after `docker rm` and after `docker compose down` / `up -d`
- [ ] `docker volume ls` and `inspect`
- [ ] Docker Hub tag and health-check stage log
