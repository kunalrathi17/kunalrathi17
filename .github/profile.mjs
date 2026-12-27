// Run with node .github/profile.mjs. Only GitHub's public profile data is used.
import { readFile, writeFile } from 'node:fs/promises'
import { pathToFileURL } from 'node:url'

const handle = 'kunalrathi17'
const api = 'https://api.github.com'
const headers = { 'User-Agent': handle + '-readme', Accept: 'application/vnd.github+json' }
if (process.env.GITHUB_TOKEN) headers.Authorization = 'Bearer ' + process.env.GITHUB_TOKEN

async function get(url, options) {
  const r = await fetch(url, { ...options, signal: AbortSignal.timeout(20000) })
  if (!r.ok) throw new Error(url + ' returned ' + r.status)
  return r
}

// Retain unchanged language data briefly when running the development preview.
const languageCache = new Map()
async function reposAndLanguages() {
  const repos = []
  for (let page = 1; ; page++) {
    const url = api + '/users/' + handle + '/repos?type=owner&per_page=100&page=' + page
    const batch = await (await get(url, { headers })).json()
    repos.push(...batch.filter(repo => !repo.private))
    if (batch.length < 100) break
  }
  const bytes = new Map()
  let stars = 0
  for (const repo of repos) {
    // Exclude forks and the profile's own analytics generator from language totals.
    if (repo.fork) continue
    stars += repo.stargazers_count
    if (repo.name.toLowerCase() === handle) continue
    const url = api + '/repos/' + handle + '/' + encodeURIComponent(repo.name) + '/languages'
    let stored = languageCache.get(repo.id)
    if (!stored || stored.pushed !== repo.pushed_at || stored.until < Date.now()) {
      const sizes = await (await get(url, { headers })).json()
      stored = { sizes, pushed: repo.pushed_at, until: Date.now() + 30*60*1000 }
      languageCache.set(repo.id, stored)
    }
    const sizes = stored.sizes
    for (const [name, size] of Object.entries(sizes)) {
      bytes.set(name, (bytes.get(name) || 0) + size)
    }
  }
  const langs = [...bytes].sort((a, b) => b[1] - a[1])
  if (!langs.length) throw new Error('No language data')
  if (langs.length > 6) langs.push(['Other', langs.splice(5).reduce((n, [,b]) => n + b, 0)])
  return { repos: repos.length, stars, langs }
}

// The public calendar uses weekday rows. Join tooltips by ID before sorting by date.
// Refuse incomplete data to preserve the last good cards if the markup changes.
async function calendar() {
  const page = await (await get('https://github.com/users/' + handle + '/contributions')).text()
  const tips = new Map([...page.matchAll(/<tool-tip\b[^>]*\bfor="([^"]+)"[^>]*>\s*(No|[\d,]+) contributions? on /g)]
    .map(([,id,n]) => [id, n === 'No' ? 0 : Number(n.replaceAll(',', ''))]))
  const days = [...page.matchAll(/<td\b[^>]*\bdata-date="(\d{4}-\d\d-\d\d)"[^>]*>/g)]
    .map(([cell, date]) => ({ date, count: tips.get(cell.match(/\bid="([^"]+)"/)?.[1]) }))
    .sort((a,b) => a.date.localeCompare(b.date))
  const expected = page.match(/id="js-contribution-activity-description"[^>]*>\s*([\d,]+)\s+contributions?\b/)?.[1]
  const total = days.reduce((n, d) => n + d.count, 0)
  const gap = days.some(({date}, i) => i && Date.parse(date) - Date.parse(days[i-1].date) !== 86400000)
  const today = new Date().toISOString().slice(0,10)
  if (days.length < 365 || days.at(-1)?.date !== today || gap || total !== Number(expected?.replaceAll(',', ''))) {
    throw new Error('Incomplete contribution calendar')
  }
  return days
}

export function summarize(days) {
  let total = 0, active = 0, peak = 0, current = 0, longest = 0
  for (const [i,{count}] of days.entries()) {
    total += count
    if (count) {
      active++
      peak = Math.max(peak, count)
      longest = Math.max(longest, ++current)
    } else if (i < days.length - 1) {
      // Today's streak can still be extended until the day ends.
      current = 0
    }
  }
  return { total, active, peak, current, longest }
}

// Graphics share a single, verified data snapshot. Render both layouts before writing.
const heading = await readFile(new URL('./heading.svg', import.meta.url), 'utf8')
const esc = s => String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
const txt = (x, y, value, style='label', anchor='start') =>
  `<text x="${x}" y="${y}" class="${style}" text-anchor="${anchor}">${esc(value)}</text>`
const line = (x, y, w) => `<path stroke="#373636" d="M${x} ${y}h${w}"/>`
const shortDate = iso => new Date(iso).toLocaleDateString('en-GB', {
  day: '2-digit', month: 'short', timeZone: 'UTC'
}).toUpperCase()

// One mark per day. A grey baseline tick means no contributions.
function dailyChart(days, x, y, width) {
  const counts = days.map(day => day.count)
  const max = Math.max(...counts, 1)
  const step = width / days.length
  const total = counts.reduce((sum,n) => sum + n,0)
  let graph = txt(x,y,'DAILY CONTRIBUTIONS','label')
    + txt(x+width,y,total.toLocaleString('en-US') + ' IN 28 DAYS','accent','end')
  for (let offset of [18, 53, 88]) graph += line(x,y+offset,width)
  const bars = counts.map((n,i) => {
    const h = n ? Math.max(2, 70*n/max) : 3
    const color = !n ? '#535256' : n===max ? '#fff1da' : '#ff493a'
    return `<rect x="${(x+i*step+1).toFixed(1)}" y="${(y+88-h).toFixed(1)}" width="${(step-3).toFixed(1)}" height="${h.toFixed(1)}" fill="${color}"><title>${days[i].date} · ${n}</title></rect>`
  }).join('\n')
  return graph + '\n' + bars + '\n' + txt(x,y+107,shortDate(days[0].date))
    + txt(x+width,y+107,shortDate(days.at(-1).date),'label','end')
}

function languagePanel(langs, w, top, small) {
  const sum = langs.reduce((n,[,b]) => n+b,0)
  const colors = ['#ff4738','#ffad57','#fff1da','#9fb7c4','#7cd7bf','#b19fcd']
  let x = 18
  let html = txt(x,top,'LANGUAGES','label') + txt(w-18,top,'BYTES  /  NON-FORK CODE','muted','end')
  const cols = small ? 2 : 3
  for (const [i,[lang,bytes]] of langs.entries()) {
    const share = bytes / sum
    const span = share * (w-36)
    const u = 18 + (i%cols) * (w-18)/cols
    const v = top+52 + Math.floor(i/cols)*25
    const name = lang.length > (small?12:20) ? lang.slice(0,small?11:19)+'…' : lang
    html += `\n<rect x="${x.toFixed(2)}" y="${top+13}" width="${span.toFixed(2)}" height="9" fill="${colors[i]}"/>`
    html += `<path fill="${colors[i]}" d="M${u+3} ${v-11}h7l-3 11h-7z"/>`
    html += txt(u+17, v, name, 'language')
    html += txt(u+(w-18)/cols-19, v, (share*100).toFixed(2)+'%', 'percent','end')
    x+=span
  }
  return html
}

function panel({days,stats,data}, small, updated) {
  const w = small ? 390 : 784
  const y = small ? 344 : 209
  const langY = y + 103
  const h = langY + 78 + (Math.ceil(data.langs.length / (small?2:3))-1)*25
  const metrics = [[stats.active,'ACTIVE DAYS'],[stats.current,'STREAK'],[stats.longest,'BEST RUN'],[data.repos,'REPOS'],[data.stars,'STARS']]
  const unit = (w-32)/metrics.length
  const summary = metrics.map(([value,label],i)=>{
    const cx = 16+unit*(i+0.5)
    const rule = i ? `<path stroke="#373636" d="M${16+unit*i} ${y+16}v43"/>` : ''
    return rule + txt(cx,y+37,value,'number','middle') + txt(cx,y+56,label,'metric','middle')
  }).join('\n')
  const total = stats.total.toLocaleString('en-US')
  const stamp = shortDate(updated)+' '+updated.slice(0,4)+' · '+updated.slice(11,16)+' UTC'
  const alt = `${total} contributions in the past year, ${stats.active} active days, ${stats.current} day streak, longest streak ${stats.longest} days. ${data.repos} public repositories and ${data.stars} stars. Language shares exclude forks and this profile.`
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-labelledby="title desc">
<!-- Updated ${updated} -->
<title id="title">GitHub activity · Kunal Rathi</title>
<desc id="desc">${alt}</desc>
<style>
  text { fill:#fff1da; font: 600 14px Arial,Helvetica,sans-serif }
  .label,.accent,.muted,.metric,.percent { font: bold ${small?12:13}px 'Courier New',monospace; letter-spacing:.25px }
  .label,.metric,.percent { fill:#d3cdc4 }
  .muted { fill:#b6b1ac }
  .accent { fill:#ff665a }
  .total,.number { font-family:Arial,Helvetica,sans-serif;font-weight:900;font-style:italic }
  .total { font-size:${total.length>5?54:74}px; letter-spacing:-3px }
  .number { font-size:${small?24:28}px }
  .metric { font-size:${small?10:12}px }
  .language { font-size:${small?13:15}px }
</style>
<rect width="${w}" height="${h}" fill="#101114"/>
${heading.trim()}
${small ? '' : txt(w-18,31,'UPDATED  '+stamp,'muted','end')}
${line(17,49.5,w-34)}
${txt(17,139,total,'total')}
${txt(20,163,'CONTRIBUTIONS','label')}
${txt(20,183,'PAST YEAR','accent')}
${small ? txt(w-17,92,'UPDATED','muted','end')+txt(w-17,115,stamp.split(' · ')[0],'label','end')+txt(w-17,136,stamp.slice(-9),'label','end') : ''}
${dailyChart(days.slice(-28),small?18:244,small?213:77,small?354:w-262)}
${line(17,y,w-34)}
${summary}
${line(17,y+73,w-34)}
${languagePanel(data.langs, w, langY, small)}
</svg>\n`
}

// Local previews can poll the public calendar more often than the rate-limited REST API.
let lastRepos, nextCheck = 0
export async function loadStats() {
  const cached = lastRepos && Date.now() < nextCheck
  const [days, data] = await Promise.all([calendar(), cached ? lastRepos : reposAndLanguages()])
  if (!cached) {
    lastRepos = data
    nextCheck = Date.now() + 115000
  }
  return {days, data, stats: summarize(days)}
}

export function render(stats, time) {
  return { 'telemetry.svg': panel(stats,false,time), 'telemetry-mobile.svg': panel(stats,true,time) }
}

async function refresh() {
  const snapshot = await loadStats()
  const time = new Date().toISOString()
  const files = render(snapshot,time)
  const asset = name => new URL('../assets/'+name,import.meta.url)
  const read = async name => {
    try { return (await readFile(asset(name),'utf8')).replaceAll('\r','') }
    catch (error) { if (error.code === 'ENOENT') return ''; throw error }
  }
  // Keep the visible update time and git history stable between actual changes.
  const previous = await read('telemetry.svg')
  const oldTime = previous.match(/<!-- Updated (\S+) -->/)?.[1]
  console.log(snapshot.days.at(-1).date,snapshot.stats,snapshot.data)
  if (oldTime) {
    const comparable = render(snapshot,oldTime)
    if (previous === comparable['telemetry.svg'] && await read('telemetry-mobile.svg') === comparable['telemetry-mobile.svg']) {
      console.log('Activity unchanged')
      return
    }
  }
  for (const [name,svg] of Object.entries(files)) await writeFile(asset(name),svg)
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) await refresh()
