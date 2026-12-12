/**
 * Fills a local Orbit database with people, orbits, launches, echoes and
 * resonances, so the Field, Explore and profiles have something to show.
 * Development only: never point it at a database that matters.
 *
 *   bun apps/backend/scripts/seed-orbit.ts --for <your-handle> [--backdate] [--reset] [--dir <data folder>]
 *
 * --for       The planet to build around: it gets satellites and launches spread over the past year.
 * --backdate  Also moves that planet's creation date 14 months back. Without it a new planet's map
 *             cannot reach further back than the planet is old, so the older launches stay hidden.
 *             It is not undone by --reset.
 * --reset     First removes everything this script added, and anything real that hangs off it
 *             (your echoes on seed launches, your orbits of seed people, their resonances on your launches).
 * --dir       Where dev.sqlite and orbit.sqlite live (default: apps/backend/data). Both must exist.
 *
 * Everything it adds has an id starting with "seed-". Without --reset it only adds: rows that are
 * already there are left as they are, so running it twice changes nothing and removes nothing.
 * The seed people sign in with the password in SEED_PASSWORD, or a random one printed at the end.
 */
import { Database } from "bun:sqlite"
import { randomBytes } from "node:crypto"
import { existsSync } from "node:fs"
import { join, resolve } from "node:path"

const arg = (name: string) => {
  const at = process.argv.indexOf(`--${name}`)
  return at === -1 ? undefined : process.argv[at + 1]
}
const dir = resolve(arg("dir") ?? join(import.meta.dir, "../data"))
const centreHandle = arg("for")
const backdate = process.argv.includes("--backdate")
const reset = process.argv.includes("--reset")
if (!centreHandle || centreHandle.startsWith("--")) {
  console.error("Say which planet to build around: --for <handle>")
  process.exit(1)
}
for (const file of ["dev.sqlite", "orbit.sqlite"]) {
  // Opening a missing file would quietly create an empty database.
  if (!existsSync(join(dir, file))) {
    console.error(`No ${file} in ${dir}. Start the backend once to create it, or pass --dir.`)
    process.exit(1)
  }
}

const HOUR = 3_600_000
const DAY = 24 * HOUR
const NOW = Date.now()
const ago = (ms: number) => new Date(NOW - ms).toISOString()

/** The same "random" numbers every run, so two runs give the same picture. */
function mulberry32(seed: number) {
  let a = seed
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
const random = mulberry32(20261213)
const pick = <T>(items: ReadonlyArray<T>): T => items[Math.floor(random() * items.length)]!
const between = (low: number, high: number) => low + random() * (high - low)

const PEOPLE: ReadonlyArray<readonly [handle: string, name: string, bio: string]> = [
  ["ana", "Ana Reyes", "Watching the sky from Cebu."],
  ["ben", "Ben Okafor", "Radio amateur. Antennas, mostly broken ones."],
  ["chloe", "Chloé Martin", "Tide tables and long walks."],
  ["dev", "Dev Patel", "Builds small tools. Ships on Fridays, regrets on Mondays."],
  ["eli", "Eli Novak", "Night shift. Day dreamer."],
  ["fatima", "Fatima Zahra", "Maps, mostly of places that no longer exist."],
  ["gus", "Gus Lindqvist", "Sourdough, synths, slow trains."],
  ["hana", "Hana Sato", "Film photography and too many notebooks."],
  ["ivo", "Ivo Petrov", "Cycling across things that are too big to cycle across."],
  ["jules", "Jules Moreau", "Writes letters. Sends about half."],
  ["kai", "Kai Mahoe", "Surf report, unreliable."],
  ["lena", "Lena Fischer", "Bird counts and bad puns."],
  ["milo", "Milo Grant", "Learning the cello at forty."],
  ["noor", "Noor Haddad", "Urban gardens. Tomatoes against all odds."],
  ["otto", "Otto Brandt", "Collects weather."],
  ["priya", "Priya Nair", "Astronomy club treasurer, reluctantly."],
  ["quinn", "Quinn Avery", "Type design and typos."],
  ["rosa", "Rosa Delgado", "Community radio, Thursdays."],
  ["sami", "Sami Korhonen", "Sauna, lake, repeat."],
  ["tess", "Tess Whitlock", "Restores old bicycles."],
  ["uma", "Uma Rao", "Reads the footnotes first."],
  ["vik", "Vik Andersson", "Mountain huts and instant coffee."],
  ["wren", "Wren Ashby", "Field recordings of ordinary rooms."],
  ["yara", "Yara Costa", "Ferry timetables are my love language."],
]

const LAUNCHES = [
  "Does anyone else keep a notebook just for tides?",
  "Rebuilt the antenna for the third time. It finally hears something.",
  "First clear night in two weeks. Saturn was worth the cold.",
  "Small win: the tomatoes survived the storm.",
  "Trying to write one honest paragraph a day. Day four.",
  "The ferry was late and the light was perfect. I'll take it.",
  "Counted eleven herons before breakfast. New record for the pier.",
  "Why do all good ideas arrive in the shower and leave with the towel?",
  "Found a 1974 bus map in a library book. Half the routes still run.",
  "Shipped the tiny tool nobody asked for. Three people already use it.",
  "Slow train, window seat, no signal. Best office I've had all year.",
  "The cello and I have reached an understanding. It wins.",
  "Somebody explain barometers to me like I'm a houseplant.",
  "Developed a roll from last winter. Forgot how blue that week was.",
  "Community radio tonight: two hours of songs about weather.",
  "Fixed a bike older than me. It rides better than mine.",
  "Mountain hut, no power, one candle, a full notebook.",
  "Recorded the sound of an empty swimming pool. Surprisingly loud.",
  "Reading the footnotes of a book about footnotes. Send help.",
  "Low tide exposed the old pier posts again. They look like a ribcage.",
  "New typeface draft. The lowercase g is fighting me.",
  "Sauna at minus twelve. The lake had opinions.",
  "Garden update: the beans have declared independence from the trellis.",
  "Wrote a letter by hand. My wrist filed a complaint.",
  "The weather station logged its ten-thousandth reading today.",
  "Saw the space station pass over the harbour. Waved, obviously.",
  "Coffee tastes better when the map is unfolded next to it.",
  "Anyone here ever cycled a border just to say they did?",
  "The pier lights came back on after three years. People clapped.",
  "Question for the night owls: what do you listen to at 3am?",
]

const ECHOES = [
  "Same here, every single time.",
  "This made my morning.",
  "Tell me more about this.",
  "I tried that once. Never again.",
  "Saving this for later.",
  "You've convinced me to try.",
  "Where was this? It sounds wonderful.",
  "Counter-point: it's better in the rain.",
  "I have questions. Mostly good ones.",
  "Adding this to the list.",
  "The second sentence is the whole thing.",
  "Please keep posting these.",
]

/** The centre planet's own launches, oldest topic first. */
const CENTRE_LAUNCHES = [
  "Starting a notebook here. First entry: hello.",
  "Spent the evening sketching what a calmer feed could look like.",
  "Idea: a timeline you zoom instead of scroll.",
  "Walked the long way home to think. It helped.",
  "Prototype one is ugly and I love it.",
  "What would you want to see first when you open an app like this?",
  "Rewrote the same function three times. The fourth is the charm.",
  "Quiet week. Reading more than writing.",
  "Found the bug. It was me. It is always me.",
  "A planet for every person is a nice way to think about people.",
  "Shipped the map. It moves.",
  "Coffee, rain, a long list. Good day.",
  "Somebody orbit me so I can test this properly.",
  "Late night, small progress, big relief.",
  "Glass everywhere. Might have overdone the blur.",
  "The best feature this week was deleting a feature.",
  "Thinking about what 'trending' should mean on a small network.",
  "Morning pages, but for product ideas.",
  "Three people tried it today. Two smiled.",
  "Back to the antenna of this project: the data model.",
  "If a launch travels away from you over time, what does replying do to it?",
  "Tonight the sky is clear and the build is green.",
  "Notes to self: sleep is a feature.",
  "Trying the 3D view on a phone. It holds up.",
]

const password = process.env.SEED_PASSWORD ?? randomBytes(9).toString("base64url")
const passwordHash = await Bun.password.hash(password)

const users = new Database(join(dir, "dev.sqlite"))
const orbit = new Database(join(dir, "orbit.sqlite"))
orbit.exec("PRAGMA foreign_keys = ON")

const centre = orbit.query<{ user_id: string; handle: string }, [string]>("SELECT user_id, handle FROM planets WHERE lower(handle) = lower(?)").get(centreHandle)
if (!centre) {
  console.error(`No planet called @${centreHandle} in ${dir}. Sign up and create it first.`)
  process.exit(1)
}

if (reset) {
  // Seed rows, and what hangs off them: the foreign keys don't cascade from launches or planets.
  const seedLaunch = "(id LIKE 'seed-%' OR planet_id LIKE 'seed-%' OR parent_id LIKE 'seed-%' OR root_id LIKE 'seed-%' OR drifted_from_id LIKE 'seed-%')"
  orbit.transaction(() => {
    orbit.exec(`DELETE FROM resonances WHERE planet_id LIKE 'seed-%' OR launch_id IN (SELECT id FROM launches WHERE ${seedLaunch})`)
    orbit.exec("DELETE FROM orbits WHERE satellite_id LIKE 'seed-%' OR planet_id LIKE 'seed-%'")
    orbit.exec(`DELETE FROM launches WHERE parent_id IS NOT NULL AND ${seedLaunch}`)
    orbit.exec(`DELETE FROM launches WHERE ${seedLaunch}`)
    orbit.exec("DELETE FROM planets WHERE user_id LIKE 'seed-%'")
  })()
  users.exec("DELETE FROM users WHERE id LIKE 'seed-%'")
}

const taken = new Set(
  orbit
    .query<{ handle: string }, []>("SELECT lower(handle) AS handle FROM planets WHERE user_id NOT LIKE 'seed-%'")
    .all()
    .map((row) => row.handle),
)

interface Person {
  readonly id: string
  readonly joined: number
}
const people: Array<Person> = []
const addUser = users.prepare("INSERT OR IGNORE INTO users (id, email, password_hash, email_verified_at, created_at) VALUES (?, ?, ?, ?, ?)")
const addPlanet = orbit.prepare("INSERT OR IGNORE INTO planets (user_id, handle, display_name, bio, created_at, deleted_at) VALUES (?, ?, ?, ?, ?, NULL)")
const addOrbit = orbit.prepare("INSERT OR IGNORE INTO orbits (satellite_id, planet_id, created_at) VALUES (?, ?, ?)")
const addLaunch = orbit.prepare(
  "INSERT OR IGNORE INTO launches (id, planet_id, content, parent_id, root_id, drifted_from_id, created_at, deleted_at) VALUES (?, ?, ?, ?, ?, NULL, ?, NULL)",
)
const addResonance = orbit.prepare("INSERT OR IGNORE INTO resonances (launch_id, planet_id, created_at) VALUES (?, ?, ?)")

/** What was really added: a row that was already there is not counted. */
const counts = { people: 0, orbits: 0, launches: 0, echoes: 0, resonances: 0 }

// Who to add: decided first, so both databases get the same people. Someone real with the handle keeps it.
const cast = PEOPLE.filter(([handle]) => !taken.has(handle)).map(([handle, name, bio]) => ({
  id: `seed-${handle}`,
  handle,
  name,
  bio,
  // Joined some time in the last 13 months.
  joined: between(20 * DAY, 400 * DAY),
}))

users.transaction(() => {
  for (const person of cast) addUser.run(person.id, `${person.handle}@seed.orbit.test`, passwordHash, ago(person.joined), ago(person.joined))
  // So the password printed below is the one that works, on a second run too.
  users.prepare("UPDATE users SET password_hash = ? WHERE id LIKE 'seed-%'").run(passwordHash)
})()

orbit.transaction(() => {
  for (const person of cast) {
    counts.people += addPlanet.run(person.id, person.handle, person.name, person.bio, ago(person.joined)).changes
    people.push({ id: person.id, joined: person.joined })
  }

  if (backdate) orbit.prepare("UPDATE planets SET created_at = ? WHERE user_id = ?").run(ago(425 * DAY), centre.user_id)

  // Two thirds of them orbit the centre planet, at some point after they joined.
  for (const person of people) {
    if (random() < 0.67) counts.orbits += addOrbit.run(person.id, centre.user_id, ago(between(HOUR, person.joined))).changes
    // The centre orbits a few back, and everyone orbits a handful of others.
    if (random() < 0.3) counts.orbits += addOrbit.run(centre.user_id, person.id, ago(between(HOUR, person.joined))).changes
    for (let i = 0; i < 4; i++) {
      const other = pick(people)
      if (other.id !== person.id) {
        counts.orbits += addOrbit.run(person.id, other.id, ago(between(HOUR, Math.min(person.joined, other.joined)))).changes
      }
    }
  }

  /** One launch, with the echoes and resonances its `pull` (0 quiet to 1 loud) earns it. */
  const launch = (id: string, author: string, content: string, age: number, pull: number) => {
    counts.launches += addLaunch.run(id, author, content, null, null, ago(age)).changes
    const echoes = Math.floor(pull * between(0, 7))
    // Start somewhere in the list and walk it, so one launch never gets the same echo twice.
    const first = Math.floor(random() * ECHOES.length)
    for (let i = 0; i < echoes; i++) {
      const echoer = pick(people)
      // An echo comes after its launch, and after the person echoing had a planet.
      const at = Math.min(age, echoer.joined) * between(0.05, 0.95)
      counts.echoes += addLaunch.run(`${id}-e${i}`, echoer.id, ECHOES[(first + i) % ECHOES.length]!, id, id, ago(at)).changes
    }
    const resonances = Math.floor(pull * between(0, people.length))
    for (let i = 0; i < resonances; i++) {
      const fan = pick(people)
      // Nobody resonates with their own launch.
      if (fan.id === author) continue
      counts.resonances += addResonance.run(id, fan.id, ago(Math.min(age, fan.joined) * between(0.05, 0.95))).changes
    }
  }

  // Everyone else: six launches each, more of them recent than old.
  let n = 0
  for (const person of people) {
    for (let i = 0; i < 6; i++) {
      // Squaring pushes ages towards now: half of them fall in the newest quarter of the person's time here.
      const age = Math.max(20 * 60_000, person.joined * random() ** 2)
      launch(`seed-l${n++}`, person.id, pick(LAUNCHES), age, random() ** 2)
    }
  }

  // The centre planet: its launches spread from a year ago to an hour ago, so every span has some.
  CENTRE_LAUNCHES.forEach((content, index) => {
    const along = index / (CENTRE_LAUNCHES.length - 1)
    // Never older than a backdated planet (425 days), or the map could not reach it.
    const age = Math.min(415 * DAY, Math.max(HOUR, 380 * DAY * (1 - along) ** 2.2 * between(0.85, 1.15)))
    launch(`seed-c${index}`, centre.user_id, content, age, between(0.2, 1))
  })
})()

users.close()
orbit.close()

console.log(`Seeded ${dir} around @${centre.handle}:`)
console.log(`  added ${counts.people} people, ${counts.orbits} orbits, ${counts.launches} launches, ${counts.echoes} echoes, ${counts.resonances} resonances`)
if (backdate) console.log(`  @${centre.handle}'s planet now dates from 14 months ago`)
console.log(`  Seed people sign in as <handle>@seed.orbit.test with the password: ${password}`)
