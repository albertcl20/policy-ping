# Policy Ping

A tiny policy acknowledgment tracker for small teams.

## What it does

- Tracks policy versions, effective dates, and reissue reasons
- Shows who has signed, who is pending, and who is overdue
- Generates copy-ready reminder messages for stragglers
- Stores everything locally in the browser for instant demo use
- Protects the deployed app with `APP_PASSWORD`

## Scripts

```bash
npm install
npm run dev
npm run lint
npm run build
npm run verify:deploy
```

## Deploy verification

Set:

- `DEPLOY_URL`
- `APP_PASSWORD` (optional but recommended)

Then run:

```bash
npm run verify:deploy
```
