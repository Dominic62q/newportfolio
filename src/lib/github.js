const GITHUB_USERNAME = 'Dominic62q'
const GITHUB_EVENTS_URL = `https://api.github.com/users/${GITHUB_USERNAME}/events/public?per_page=100`
const GITHUB_REPOS_URL = `https://api.github.com/users/${GITHUB_USERNAME}/repos?sort=pushed&per_page=20`

function topRepoByDay(dayRepos) {
  const out = {}
  for (const [iso, repos] of dayRepos) {
    let best = null
    for (const [name, n] of repos) if (!best || n > best[1]) best = [name, n]
    if (best) out[iso] = best[0]
  }
  return out
}

function buildFallbackPayload(events, repos) {
  const dayCounts = new Map()
  const dayRepos = new Map()
  const hourly = Array(24).fill(0)
  const recent = []
  const prefix = new RegExp(`^${GITHUB_USERNAME}/`, 'i')

  for (const event of Array.isArray(events) ? events : []) {
    const dt = new Date(event.created_at)
    if (Number.isNaN(dt.getTime())) continue
    const iso = dt.toISOString().slice(0, 10)
    const hour = dt.getUTCHours()
    const repoFull = event.repo?.name || ''
    const repo = repoFull.replace(prefix, '') || 'github'
    if (['PushEvent', 'PullRequestEvent', 'CreateEvent', 'ReleaseEvent'].includes(event.type)) {
      const perDay = dayRepos.get(iso) ?? new Map()
      perDay.set(repo, (perDay.get(repo) || 0) + 1)
      dayRepos.set(iso, perDay)
    }

    if (event.type === 'PushEvent') {
      const commits = event.payload?.commits ?? []
      const count = Math.max(1, commits.length)
      dayCounts.set(iso, (dayCounts.get(iso) || 0) + count)
      hourly[hour] += count

      if (commits.length > 0) {
        for (const commit of [...commits].reverse()) {
          recent.push({
            repo,
            repoFull,
            message: commit.message.split('\n')[0],
            type: 'Push',
            createdAt: event.created_at,
            url: `https://github.com/${repoFull}/commit/${commit.sha}`,
          })
        }
      } else {
        const branch = event.payload?.ref?.replace('refs/heads/', '') || 'main'
        recent.push({
          repo,
          repoFull,
          message: `Pushed updates to ${branch}`,
          type: 'Push',
          createdAt: event.created_at,
          url: `https://github.com/${repoFull}`,
        })
      }
    } else if (
      event.type === 'PullRequestEvent' ||
      event.type === 'CreateEvent' ||
      event.type === 'ReleaseEvent'
    ) {
      dayCounts.set(iso, (dayCounts.get(iso) || 0) + 1)
      hourly[hour] += 1
      const message =
        event.type === 'PullRequestEvent'
          ? `PR ${event.payload?.action}: ${event.payload?.pull_request?.title || repo}`
          : event.type === 'ReleaseEvent'
            ? `Released ${event.payload?.release?.tag_name || repo}`
            : `Created ${event.payload?.ref_type || 'branch'} ${event.payload?.ref || ''}`.trim()
      recent.push({
        repo,
        repoFull,
        message,
        type: event.type.replace('Event', ''),
        createdAt: event.created_at,
        url: `https://github.com/${repoFull}`,
      })
    }
  }

  const today = new Date()
  const days = []
  let total = 0
  let activeDays = 0
  for (let i = 111; i >= 0; i--) {
    const d = new Date(today)
    d.setUTCDate(today.getUTCDate() - i)
    const iso = d.toISOString().slice(0, 10)
    const count = dayCounts.get(iso) || 0
    total += count
    if (count > 0) activeDays++
    days.push({ date: iso, count })
  }

  const langCounts = new Map()
  const repoPulse = {}
  const activeRepos = []
  for (const repo of Array.isArray(repos) ? repos : []) {
    if (repo.fork) continue
    if (repo.language) langCounts.set(repo.language, (langCounts.get(repo.language) || 0) + 1)
    const pulse = {
      name: repo.name,
      fullName: repo.full_name,
      pushedAt: repo.pushed_at,
      language: repo.language || null,
      stars: repo.stargazers_count || 0,
      url: repo.html_url,
    }
    repoPulse[repo.full_name.toLowerCase()] = pulse
    if (repo.owner?.login?.toLowerCase() === GITHUB_USERNAME.toLowerCase()) {
      repoPulse[repo.name.toLowerCase()] = pulse
    }
    if (activeRepos.length < 5) activeRepos.push(pulse)
  }

  const totalLangs = [...langCounts.values()].reduce((a, b) => a + b, 0) || 1
  const languages = [...langCounts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 4)
    .map(([name, count]) => ({ name, pct: Math.max(1, Math.round((count / totalLangs) * 100)) }))

  const peakValue = Math.max(...hourly)
  return {
    available: true,
    username: GITHUB_USERNAME,
    source: 'public',
    hasPrivateCounts: false,
    summary: {
      total,
      activeDays,
      windowDays: days.length,
      privateCount: 0,
      yearTotal: total,
      peakHour: peakValue > 0 ? hourly.indexOf(peakValue) : null,
    },
    days,
    hourly,
    recent: recent.slice(0, 8),
    dayRepo: topRepoByDay(dayRepos),
    languages,
    activeRepos,
    repoPulse,
    updatedAt: new Date().toISOString(),
  }
}

export async function fetchGithubActivity() {
  try {
    const response = await fetch('/api/github-activity', {
      headers: { Accept: 'application/json' },
      cache: 'no-store',
    })
    if (response.ok) {
      const payload = await response.json()
      if (payload?.available) return payload
    }
  } catch {
    /* Fall back to public GitHub REST if the serverless route is unavailable. */
  }

  const [eventsRes, reposRes] = await Promise.all([
    fetch(GITHUB_EVENTS_URL, { headers: { Accept: 'application/vnd.github+json' }, cache: 'no-store' }),
    fetch(GITHUB_REPOS_URL, { headers: { Accept: 'application/vnd.github+json' }, cache: 'no-store' }),
  ])

  if (!eventsRes.ok && !reposRes.ok) {
    throw new Error('GitHub activity unavailable')
  }

  const events = eventsRes.ok ? await eventsRes.json() : []
  const repos = reposRes.ok ? await reposRes.json() : []
  return buildFallbackPayload(events, repos)
}

export function repoPulseForUrl(repoPulse, githubUrl) {
  if (!repoPulse || !githubUrl) return null
  try {
    const pathname = new URL(githubUrl).pathname.replace(/^\/|\/$/g, '').toLowerCase()
    if (!pathname) return null
    return repoPulse[pathname] || repoPulse[pathname.split('/').pop()] || null
  } catch {
    return null
  }
}
