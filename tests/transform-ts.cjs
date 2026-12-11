const ts = require('typescript')

exports.process = (source, fileName) => ({
  code: ts.transpileModule(source, {
    fileName,
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText,
})
