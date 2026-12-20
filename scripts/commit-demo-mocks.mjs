// Commits docs/.vitepress/docs-mocks.json to the default branch after scripts/demo-mocks.mjs
// changed it. COMMIT_MESSAGE overrides the message (the merge pipeline adds [skip ci],
// because it already builds and deploys the new file).
import { readFileSync } from 'node:fs'

const { CI_API_V4_URL, CI_PROJECT_ID, CI_DEFAULT_BRANCH, DOCS_BOT_TOKEN, COMMIT_MESSAGE } = process.env
if (!DOCS_BOT_TOKEN) {
  console.error('DOCS_BOT_TOKEN is required to commit changed demo URLs. Download docs-mocks.json from the job artifacts.')
  process.exit(1)
}
const file_path = 'docs/.vitepress/docs-mocks.json'
const result = await fetch(`${CI_API_V4_URL}/projects/${CI_PROJECT_ID}/repository/commits`, {
  method: 'POST',
  redirect: 'error',
  headers: { 'PRIVATE-TOKEN': DOCS_BOT_TOKEN, 'Content-Type': 'application/json' },
  body: JSON.stringify({
    branch: CI_DEFAULT_BRANCH,
    author_name: 'keystr0ke',
    author_email: '7391756+gh-keystr0ke@users.noreply.github.com',
    commit_message: COMMIT_MESSAGE || 'chore: refresh docs demo mocks',
    actions: [{ action: 'update', file_path, content: readFileSync(file_path, 'utf8') }],
  }),
}).catch(() => {
  throw new Error('GitLab commit request failed')
})
if (!result.ok) throw new Error(`GitLab commit failed (HTTP ${result.status})`)
