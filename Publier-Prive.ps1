$ErrorActionPreference = 'Stop'
Set-Location $PSScriptRoot
function Invoke-CheckedCommand($program, [string[]]$arguments) {
    & $program @arguments
    if ($LASTEXITCODE -ne 0) { throw "Echec de $program" }
}
Get-Command git,gh | Out-Null
gh auth status
if ($LASTEXITCODE -ne 0) { Invoke-CheckedCommand gh @('auth','login','--web','--git-protocol','https','--hostname','github.com') }
$login = gh api user --jq .login
if ($LASTEXITCODE -ne 0 -or !$login) { throw "Connexion GitHub requise" }
if (!(Test-Path .git)) { Invoke-CheckedCommand git @('init','-b','main') }
if (git remote) { throw "Depot deja relie. Verifiez git remote -v." }
Invoke-CheckedCommand git @('add','--','src','web','docs','pom.xml','.gitignore','*.cmd','*.ps1','parking.properties','smoke.py','README.md')
git diff --cached --quiet
if ($LASTEXITCODE -eq 1) {
    Invoke-CheckedCommand git @('-c',"user.name=$login",'-c',"user.email=$login@users.noreply.github.com",'commit','-m','SmartParking - application et tests')
}
Invoke-CheckedCommand gh @('repo','create',"$login/SmartParking",'--private','--source=.','--remote=origin','--push')
