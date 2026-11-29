const GITHUB_REST_BASE = 'https://api.github.com'
const GITHUB_GRAPHQL_URL = 'https://api.github.com/graphql'
const CACHE_TTL_MS = 3 * 60_000

const GRAPHQL_QUERY = `
  query ($login: String!, $from: DateTime!, $to: DateTime!) {
    user(login: $login) {
      contributionsCollection(from: $from, to: $to) {
        totalCommitContributions
        restrictedContributionsCount
        contributionCalendar {
          totalContributions
          weeks {
            contributionDays {
              date
              contributionCount
            }
          }
        }
      }
    }
  }
`

let memoryCache = { key: null, expiresAt: 0, payload: null }

function sendJson(response, status, body) {
  response.statusCode = status
  response.setHeader('Content-Type', 'application/json; charset=utf-8')
  response.setHeader('Cache-Control', 's-maxage=300, stale-while-revalidate=600')
  response.end(JSON.stringify(body))
}

function buildRestHeaders(token) {
  const headers = {
    Accept: 'application/vnd.github+json',
    'User-Agent': 'dominic-portfolio',
  }
  if (token) headers.Authorization = `Bearer ${token}`
  return headers
}

function topRepoByDay(dayRepos) {
  const out = {}
  for (const [iso, repos] of dayRepos) {
    let best = null
    for (const [name, n] of repos) if (!best || n > best[1]) best = [name, n]
    if (best) out[iso] = best[0]
  }
  return out
}

function summarizeEvents(events, username) {
  const dayCounts = new Map()
  const dayRepos = new Map()
  const hourly = Array(24).fill(0)
  const recent = []
  const prefix = new RegExp(`^${username}/`, 'i')

  for (const event of Array.isArray(events) ? events : []) {
    const dt = new Date(event.created_at)
    if (Number.isNaN(dt.getTime())) continue

    const iso = dt.toISOString().slice(0, 10)
    const hour = dt.getUTCHours() // Accra is GMT (UTC+0)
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

  return { dayCounts, hourly, recent: recent.slice(0, 8), dayRepo: topRepoByDay(dayRepos) }
}

function summarizeRepos(repos, username) {
  const list = Array.isArray(repos) ? repos : []
  const langCounts = new Map()
  const repoPulse = {}
  const activeRepos = []

  for (const repo of list) {
    if (repo.fork) continue
    if (repo.language) {
      langCounts.set(repo.language, (langCounts.get(repo.language) || 0) + 1)
    }
    const pulse = {
      name: repo.name,
      fullName: repo.full_name,
      pushedAt: repo.pushed_at,
      language: repo.language || null,
      stars: repo.stargazers_count || 0,
      url: repo.html_url,
    }
    repoPulse[repo.full_name.toLowerCase()] = pulse
    if (repo.owner?.login?.toLowerCase() === username.toLowerCase()) {
      repoPulse[repo.name.toLowerCase()] = pulse
    }
    if (activeRepos.length < 5) {
      activeRepos.push(pulse)
    }
  }

  const totalLangs = [...langCounts.values()].reduce((sum, count) => sum + count, 0) || 1
  const languages = [...langCounts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 4)
    .map(([name, count]) => ({
      name,
      pct: Math.max(1, Math.round((count / totalLangs) * 100)),
    }))

  return { languages, repoPulse, activeRepos }
}

function buildRestDays(dayCounts, totalDays = 112) {
  const today = new Date()
  const days = []
  let total = 0
  let activeDays = 0

  for (let i = totalDays - 1; i >= 0; i--) {
    const d = new Date(today)
    d.setUTCDate(today.getUTCDate() - i)
    const iso = d.toISOString().slice(0, 10)
    const count = dayCounts.get(iso) || 0
    total += count
    if (count > 0) activeDays++
    days.push({ date: iso, count })
  }

  return { days, total, activeDays }
}

async function fetchGraphqlCalendar(username, token) {
  const to = new Date()
  const from = new Date(to)
  from.setUTCDate(to.getUTCDate() - 111)

  const response = await fetch(GITHUB_GRAPHQL_URL, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
      'User-Agent': 'dominic-portfolio',
    },
    body: JSON.stringify({
      query: GRAPHQL_QUERY,
      variables: {
        login: username,
        from: from.toISOString(),
        to: to.toISOString(),
      },
    }),
  })

  if (!response.ok) return null
  const json = await response.json()
  const collection = json?.data?.user?.contributionsCollection
  if (!collection?.contributionCalendar) return null

  const allDays = collection.contributionCalendar.weeks
    .flatMap((week) => week.contributionDays)
    .slice(-112)
    .map((day) => ({
      date: day.date,
      count: day.contributionCount,
    }))

  const activeDays = allDays.filter((d) => d.count > 0).length
  const total = allDays.reduce((sum, d) => sum + d.count, 0)

  return {
    days: allDays,
    total,
    activeDays,
    privateCount: collection.restrictedContributionsCount || 0,
    yearTotal: collection.contributionCalendar.totalContributions || total,
  }
}

export function createGithubActivityHandler(environment = process.env) {
  return async function githubActivityHandler(request, response) {
    if (request.method !== 'GET') {
      response.setHeader('Allow', 'GET')
      return sendJson(response, 405, { error: 'Method not allowed' })
    }

    const username = environment.GITHUB_USERNAME || 'Dominic62q'
    const token = environment.GITHUB_TOKEN || ''
    const cacheKey = `${username}:${Boolean(token)}`

    if (memoryCache.key === cacheKey && Date.now() < memoryCache.expiresAt && memoryCache.payload) {
      return sendJson(response, 200, memoryCache.payload)
    }

    try {
      const headers = buildRestHeaders(token)
      const [eventsResponse, reposResponse, graphql] = await Promise.all([
        fetch(`${GITHUB_REST_BASE}/users/${username}/events/public?per_page=100`, { headers }),
        fetch(`${GITHUB_REST_BASE}/users/${username}/repos?sort=pushed&per_page=20`, { headers }),
        token ? fetchGraphqlCalendar(username, token).catch(() => null) : Promise.resolve(null),
      ])

      if (!eventsResponse.ok && !reposResponse.ok && !graphql) {
        return sendJson(response, 502, { available: false })
      }

      const events = eventsResponse.ok ? await eventsResponse.json() : []
      const repos = reposResponse.ok ? await reposResponse.json() : []

      const { dayCounts, hourly, recent, dayRepo } = summarizeEvents(events, username)
      const { languages, repoPulse, activeRepos } = summarizeRepos(repos, username)
      const restCalendar = buildRestDays(dayCounts, 112)

      const days = graphql ? graphql.days : restCalendar.days
      const total = graphql ? graphql.total : restCalendar.total
      const activeDays = graphql ? graphql.activeDays : restCalendar.activeDays

      const peakValue = Math.max(...hourly)
      const peakHour = peakValue > 0 ? hourly.indexOf(peakValue) : null

      const payload = {
        available: true,
        username,
        source: graphql ? 'graphql' : 'public',
        hasPrivateCounts: Boolean(graphql),
        summary: {
          total,
          activeDays,
          windowDays: days.length,
          privateCount: graphql?.privateCount ?? 0,
          yearTotal: graphql?.yearTotal ?? total,
          peakHour,
        },
        days,
        hourly,
        recent,
        dayRepo,
        languages,
        activeRepos,
        repoPulse,
        updatedAt: new Date().toISOString(),
      }

      memoryCache = {
        key: cacheKey,
        expiresAt: Date.now() + CACHE_TTL_MS,
        payload,
      }

      return sendJson(response, 200, payload)
    } catch {
      return sendJson(response, 502, { available: false })
    }
  }
}

export default createGithubActivityHandler()
