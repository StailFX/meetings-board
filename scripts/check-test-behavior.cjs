// Run from a board checkout after npm ci. Pass case names to run a subset.
// Each change is applied in a temporary directory. The working tree stays untouched.
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const { spawnSync } = require('node:child_process')

const mutations = [
  ["mine", "model/taskFilters.ts", "task.assigneeUserId === authUserId", "samePersonName(task.assignee, contextActor)"],
  ["notes", "model/taskFilters.ts", "${task.notes ?? ''}", ""],
  ["today", "model/taskFilters.ts", "task.dueDate < effectiveDate", "task.dueDate <= effectiveDate"],
  ["sort", "model/taskFilters.ts", "if (sortBy === 'default') return filtered", "if (sortBy !== undefined) return filtered"],
  ["receipt", "model/demoReceipts.ts", "left.rejectionReason === right.rejectionReason &&", ""],
  ["create-id", "model/taskEdit.ts", "assigneeUserId: fields.pickedAssignee.id,", ""],
  ["clipboard", "hooks/useTrackerCopy.ts", "writeText(trackerText(task))", "writeText(task.title)"],
  ["retry-body", "client/boardRequests.ts", "return request(path, body, signal)", "return request(path, undefined, signal)"],
  ["accept", "components/TaskCardActions.tsx", "assignmentState: 'accepted'", "assignmentState: 'rejected'"],
  ["theme", "styles/themeTokens.ts", "if (!theme || typeof theme.pine !== 'string') return boardTheme", "if (Boolean(true)) return boardTheme"],
  ["control-viewer", "model/permissions.ts", "manager || auth.role === 'member'", "manager || auth.role === 'member' || auth.role === 'viewer'"],
  ["control-revision", "model/transitions.ts", "task.revision !== command.expectedRevision", "task.revision < command.expectedRevision"],
]

const root = process.cwd()
const labels = new Set(process.argv.slice(2))
for (const label of labels) {
  if (!mutations.some(([name]) => name === label)) throw Error('Unknown case ' + label)
}
const selected = mutations.filter(([label]) => !labels.size || labels.has(label))
const modules = path.join(root, 'node_modules')
const jest = path.join(modules, 'jest/bin/jest.js')
if (!fs.existsSync(jest)) throw Error('Run npm ci in the board checkout first')
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'replica-check-'))

function run(label) {
  const json = path.join(dir, label + '.json')
  const result = spawnSync(process.execPath, [jest, '--runInBand', '--json', '--outputFile', json], {
    cwd: dir, encoding: 'utf8', maxBuffer: 8 * 1024 * 1024,
  })
  if (result.error) throw result.error
  if (!fs.existsSync(json)) throw Error(result.stderr || 'Jest failed')
  const report = JSON.parse(fs.readFileSync(json, 'utf8'))
  const failures = report.testResults.flatMap(suite =>
    suite.assertionResults.filter(t => t.status === 'failed').map(t => t.fullName))
  if (report.numRuntimeErrorTestSuites || result.status !== (failures.length ? 1 : 0)) {
    throw Error(result.stderr || 'Unexpected Jest result')
  }
  console.log(label, report.numTotalTests, failures.length, failures)
  return { total: report.numTotalTests, failures }
}

try {
  for (const name of ['tests', 'fixtures', 'src', 'jest.config.cjs', 'package.json', 'tsconfig.json']) {
    fs.cpSync(path.join(root, name), path.join(dir, name), { recursive: true })
  }
  fs.symlinkSync(modules, path.join(dir, 'node_modules'), 'junction')

  const baseline = run('baseline')
  if (!baseline.total || baseline.failures.length) throw Error('Baseline must pass')
  let detected = 0
  for (const [label, file, from, to] of selected) {
    const target = path.join(dir, 'src', file)
    const original = fs.readFileSync(target, 'utf8')
    if (original.split(from).length !== 2) throw Error('Cannot apply case to this version: ' + label)
    try {
      fs.writeFileSync(target, original.replace(from, to))
      const result = run(label)
      if (result.total !== baseline.total) throw Error('Different number of tests in case ' + label)
      if (result.failures.length) detected++
      else console.warn('Missed:', label)
    } finally {
      fs.writeFileSync(target, original)
    }
  }
  console.log('Detected', detected, 'out of', selected.length)
  if (detected !== selected.length) process.exitCode = 1
} finally {
  fs.rmSync(dir, { recursive: true, force: true })
}
