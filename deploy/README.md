# Deploying rotations.lol

The site is served by a stock nginx container that never restarts during a deploy. Each deploy builds the site into a new release folder, checks it, and swaps a symlink, so visitors never see downtime or a half-updated site. A nightly timer rebuilds automatically when ingestion adds or changes catalog items, so new skins get their prerendered pages and sitemap entries.

## Layout on the droplet

Everything lives in `/srv/rotations-lol` (override with `SITE_ROOT`).

| Path | What it holds |
|---|---|
| `www/releases/<id>/` | One complete built site per release. The id is the UTC build time plus the commit, for example `20261203T083000Z-fc73fe3`. |
| `www/current` | Symlink to the live release. nginx serves this folder. |
| `nginx/default.conf` | The live nginx config, mounted into the container. |
| `state/` | Per release records (commit, nginx config, asset list, item count), the last built `catalog-revision`, and `failed-revision` after a failed nightly run. |
| `incoming/` | Builds in progress. Never served. |
| `deploy.env` | Optional settings. Set `DEPLOY_DISCORD_WEBHOOK_URL` here to get alerts. |

The droplet checkout at `~/rotations/rotations-lol` holds the code and the `.env` with the production `VITE_` values. The untracked `public/riot.txt` there must stay, because it is copied into every build.

## How a release works

`deploy/release.sh` does the following, and the live site keeps serving the current release throughout.

1. Builds the `builder` stage of the Dockerfile with a fresh `CACHE_BUST` value, so item pages and sitemaps always come from current data.
2. Copies `dist/` out into `incoming/<id>` and moves it into `www/releases/<id>`.
3. `deploy/activate-release.sh` checks that the required files exist, that there are at least `MIN_ITEMS` item pages, and that the item count did not drop more than 5% from the live release.
4. Copies the previous release's JS and CSS files into the new release, so open tabs keep working after the swap.
5. Installs the release's nginx config when it changed, tests it with `nginx -t` inside the running container, and reloads gracefully.
6. Swaps `www/current` to the new release in one atomic rename.
7. Requests `/`, `/sales`, and `/sitemap.xml`. If any fail, it swaps back to the previous release and restores the previous nginx config.
8. Keeps the live release plus the three newest others and deletes the rest.

Any failure leaves the previous release live and posts to Discord when a webhook is set.

## Deploying code

```bash
cd ~/rotations/rotations-lol
deploy/release.sh --pull
```

`--pull` runs `git pull --ff-only` first. Without it, the script builds whatever is checked out.

## Rolling back

```bash
deploy/rollback.sh              # lists kept releases and marks the live one
deploy/rollback.sh <release-id> # makes that release live again
```

## Nightly rebuild

`deploy/nightly.sh` runs at 3:30 AM Eastern from a systemd user timer. It reads `catalog_revision` from the public `public_api_state` row, which ingestion raises only when catalog items are added, changed, or removed. When the revision is higher than the one recorded by the last release, it runs `deploy/release.sh`. Otherwise it does nothing. The check downloads one tiny row, and a rebuild downloads the catalog once, so Supabase egress stays very low.

It never ships code that is not already live. When the checkout's commit differs from the live release's commit, or tracked files have local edits, it skips the rebuild and alerts. A failed revision is not retried for 24 hours.

```bash
systemctl --user list-timers rotations-lol-nightly.timer
journalctl --user -u rotations-lol-nightly -n 50
systemctl --user start rotations-lol-nightly.service   # run the check now
```

## One-time cutover from the old image-based container

Run these on the droplet in order. The old container keeps serving until step 5.

1. Check free disk with `df -h /`. If at least 3 GB would stay free, add a second 1 GiB swapfile for 2 GiB of swap in total, because builds need more than 400 MB of memory. A second file avoids `swapoff`, which would have to pull the swapped pages back into RAM the droplet does not have.
   ```bash
   sudo fallocate -l 1G /swapfile2 && sudo chmod 600 /swapfile2
   sudo mkswap /swapfile2 && sudo swapon /swapfile2
   echo '/swapfile2 none swap sw 0 0' | sudo tee -a /etc/fstab
   free -h
   ```
2. Create the site folder.
   ```bash
   sudo mkdir -p /srv/rotations-lol && sudo chown "$USER": /srv/rotations-lol
   ```
3. Tag the running image as a fallback.
   ```bash
   docker tag rotations-lol-rotations-lol:latest rotations-lol-rotations-lol:pre-release-swap
   ```
4. Pull and build the first release. The health check runs against the old container, which is harmless.
   ```bash
   cd ~/rotations/rotations-lol && deploy/release.sh --pull
   ```
5. Switch the container to the release folder. This is the last deploy with a short restart of a second or two.
   ```bash
   docker compose up -d
   ```
6. Smoke test `/`, `/sales`, an item page, `/sitemap.xml`, a redirect such as `/skins`, and `/wishlist`.
7. Turn on the nightly timer.
   ```bash
   sudo loginctl enable-linger "$USER"
   mkdir -p ~/.config/systemd/user
   cp deploy/systemd/rotations-lol-nightly.* ~/.config/systemd/user/
   systemctl --user daemon-reload
   systemctl --user enable --now rotations-lol-nightly.timer
   ```

To go back to the old setup, check out the previous `docker-compose.yml`, run `docker tag rotations-lol-rotations-lol:pre-release-swap rotations-lol-rotations-lol:latest`, and run `docker compose up -d --no-build`.
