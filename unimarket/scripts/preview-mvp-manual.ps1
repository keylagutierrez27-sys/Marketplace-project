$ErrorActionPreference = 'Stop'
# No credentials or arguments in the command line. Variables must already be
# injected privately into this independent operator process; never load .env.
# The shared Node helper compares the explicit --remote argument locally before
# execution; the wrapper neither constructs nor prints a project reference.
if ($args.Count -ne 0) { throw 'El comando manual no admite argumentos.' }
$manualEntry = Join-Path $PSScriptRoot 'preview-mvp-manual.mjs'
& node $manualEntry
exit $LASTEXITCODE
