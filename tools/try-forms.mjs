/*
 * This commit, in the projects lyrn makes.
 *
 * The gate proves the set against itself: its own stand, its own tests, its own
 * versions of everything. A consumer has a linter, a type checker and a build of
 * its own, and what broke there was found after the tag, in a product. So every
 * form of lyrn's that stands on dowel is generated with all it can carry, given
 * the package this commit packs and the copies `dowel update` takes from it, and
 * put through the gate it ships with.
 *
 * It goes the way the upgrading guide sends a reader - install, update, codemod -
 * so the guide and the command are tried along with the copies.
 *
 *   npm install -g lyrn && pnpm build && node tools/try-forms.mjs [form...]
 */
import { execSync } from 'node:child_process'
import { existsSync, mkdtempSync, readdirSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const dir = mkdtempSync(join(tmpdir(), 'dowel-forms-'))

const ask = (command, cwd) => execSync(command, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'] })
const run = (command, cwd) => {
  console.log(`\n$ ${command}`)
  execSync(command, { cwd, stdio: ['ignore', 'inherit', 'inherit'] })
}

/** Where the project keeps its interface: beside the manifest that asks for dowel. */
function web(project) {
  const places = [project, ...readdirSync(project, { withFileTypes: true }).filter((entry) => entry.isDirectory()).map(({ name }) => join(project, name))]
  const place = places.find((at) => existsSync(join(at, 'package.json')))
  if (!place) throw new Error(`no package.json in ${project}`)
  return place
}

function tryForm({ name, addons, blocks }, tarball) {
  const project = join(dir, name)
  const all = [...addons.map((addon) => addon.name), ...blocks.names.map((block) => blocks.prefix + block)]
  run(`lyrn new try-${name} --form ${name} --with ${all.join(',')} --yes --no-hooks --path "${project}"`, dir)

  const at = web(project)
  run('pnpm install --no-frozen-lockfile', at)
  run(`pnpm add "${tarball}"`, at)
  const { packages } = JSON.parse(ask('pnpm exec dowel update --json', at))
  run('pnpm exec dowel update --write', at)
  if (packages.length > 0) run(`pnpm add ${packages.map((wanted) => `"${wanted}"`).join(' ')}`, at)
  run('pnpm exec dowel codemod --write', at)
  run('pnpm lint', at)
  run('pnpm build', at)
}

const failed = []
try {
  run(`pnpm pack --pack-destination "${dir}"`, join(root, 'packages/dowel'))
  const tarball = join(dir, readdirSync(dir).find((name) => name.endsWith('.tgz')))

  // A form that offers dowel's blocks is a form that stands on dowel.
  const asked = process.argv.slice(2)
  const forms = JSON.parse(ask('lyrn forms --json', dir)).forms.filter(({ name, blocks }) => blocks && (asked.length === 0 || asked.includes(name)))
  if (forms.length === 0) throw new Error('lyrn names no form that stands on dowel')

  for (const form of forms) {
    try {
      tryForm(form, tarball)
    } catch (error) {
      failed.push(form.name)
      console.error(`\n${form.name}: ${error.message}`)
    }
  }
  console.log(`\n${forms.length - failed.length} of ${forms.length} forms stand on this commit${failed.length > 0 ? `; these do not: ${failed.join(', ')}` : ''}.`)
} finally {
  rmSync(dir, { recursive: true, force: true, maxRetries: 5 })
}
process.exit(failed.length > 0 ? 1 : 0)
