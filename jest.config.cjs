module.exports = {
  transform: { '\\.tsx?$': '<rootDir>/tests/transform-ts.cjs' },
  moduleNameMapper: { '\\.css\\?inline$': '<rootDir>/tests/style.cjs' },
}
