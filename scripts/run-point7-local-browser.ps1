param([Parameter(Mandatory)][string]$LogFile)
$ErrorActionPreference='Stop'
$root=Split-Path -Parent $PSScriptRoot
Set-Location -LiteralPath $root
foreach($v in @('AE_E5_LAB_PYTHON','AE_E5_LAB_WORKER','AE_E5_LAB_TOOL_ROUTER')) {
 $value=[Environment]::GetEnvironmentVariable($v)
 if(!$value -or !(Test-Path -LiteralPath $value -PathType Leaf)){throw "Missing local runtime $v"}
}
if(Test-Path -LiteralPath '.env.local'){throw 'Unexpected actual environment file'}
$container='accountexpress-local7-'+([guid]::NewGuid().ToString('N').Substring(0,10))
$label='account-express-point7-owner='+$container
$listener=[Net.Sockets.TcpListener]::new([Net.IPAddress]::Loopback,0)
$listener.Start();$port=$listener.LocalEndpoint.Port;$listener.Stop()
$pw=[guid]::NewGuid().ToString('N')
$cid=docker run --detach --pull never --label $label --name $container -e POSTGRES_USER=lab -e "POSTGRES_PASSWORD=$pw" -e POSTGRES_DB=accountexpress_test_point7 -p 127.0.0.1::5432 postgres:17-alpine
if($LASTEXITCODE -ne 0 -or !$cid){throw 'DB failed'}
$code=1
try{
 for($i=0;$i -lt 45;$i++){docker exec $cid pg_isready -U lab -d accountexpress_test_point7 2>$null | Out-Null; if($LASTEXITCODE -eq 0){break};Start-Sleep -Seconds 1}
 if($LASTEXITCODE -ne 0){throw 'PG not ready'}
 $binding=docker port $cid 5432/tcp
 if($binding -notmatch '^127\.0\.0\.1:(\d+)$'){throw 'Invalid DB binding'}
 $env:DATABASE_URL="postgresql://lab:$pw@127.0.0.1:"+$Matches[1]+'/accountexpress_test_point7'
 $env:SISTEMA1_MIGRATION_DATABASE_URL=$env:DATABASE_URL
 $env:E2E_EMAIL='local7-'+[guid]::NewGuid().ToString('N')+'@accountexpress.test';$env:E2E_PASSWORD='Local7!'+[guid]::NewGuid().ToString('N');$env:E2E_COMPANY_NAME='Point Seven Fictional Company'
 $env:HMAC_SECRET=[guid]::NewGuid().ToString('N')+[guid]::NewGuid().ToString('N');$env:SESSION_SECRET=[guid]::NewGuid().ToString('N')+[guid]::NewGuid().ToString('N')
 $env:AE_POINT7_BROWSER_PORT=$port;$env:AE_E5_LAB='1';$env:WEB_SEARCH_ENABLED='false';$env:AI_DISABLED='0';$env:NEXTAUTH_URL="http://127.0.0.1:$port";$env:APP_URL=$env:NEXTAUTH_URL;$env:NEXT_TELEMETRY_DISABLED='1';$env:ACCOUNTEXPRESS_DATA_DIR=Join-Path $env:TEMP $container
 node node_modules/prisma/build/index.js migrate deploy *> $LogFile
 if($LASTEXITCODE -ne 0){throw 'Migration failed'}
 node scripts/e2e-seed.mjs *>> $LogFile
 if($LASTEXITCODE -ne 0){throw 'Seed failed'}
 node scripts/e2e-bank-rule-audit-seed.mjs *>> $LogFile
 if($LASTEXITCODE -ne 0){throw 'Bank-rule fixture failed'}
 $sql='INSERT INTO "SystemConfig" ("id","key","value","createdAt","updatedAt") VALUES (''point7-local-config'',''ai_local_mode'',''e5-local'',NOW(),NOW()) ON CONFLICT ("key") DO UPDATE SET "value"=''e5-local'',"updatedAt"=NOW();'
 docker exec $cid psql -U lab -d accountexpress_test_point7 -v ON_ERROR_STOP=1 -c $sql *>> $LogFile
 if($LASTEXITCODE -ne 0){throw 'Local selection failed'}
 node node_modules/@playwright/test/cli.js test -c playwright.point7-local.config.ts *>> $LogFile
 $code=$LASTEXITCODE
 $check='SELECT COUNT(*) AS rules, COUNT(*) FILTER (WHERE "isActive") AS active FROM "BankRule"; SELECT COUNT(*) AS journals FROM "JournalEntry";'
 docker exec $cid psql -U lab -d accountexpress_test_point7 -v ON_ERROR_STOP=1 -c $check *>> $LogFile
 if($LASTEXITCODE -ne 0){$code=1}
 if($code -eq 0){
   $integrity='DO $$ BEGIN IF (SELECT COUNT(*) FROM "BankTransaction") <> 2 OR EXISTS(SELECT 1 FROM "BankTransaction" WHERE "glAccountId" IS NOT NULL OR "matchedRuleId" IS NOT NULL OR "journalEntryId" IS NOT NULL OR "isReconciled") THEN RAISE EXCEPTION ''Browser rollback did not restore movement baseline''; END IF; IF (SELECT COUNT(*) FROM "JournalEntry") <> 2 OR EXISTS(SELECT 1 FROM "JournalEntry" WHERE status <> ''void'') THEN RAISE EXCEPTION ''Browser rollback failed to retain two void journals''; END IF; END $$;'
   docker exec $cid psql -U lab -d accountexpress_test_point7 -v ON_ERROR_STOP=1 -c $integrity *>> $LogFile
   if($LASTEXITCODE -ne 0){$code=1}else{ 'BROWSER_FINAL_INTEGRITY_GREEN' | Out-File -Append -Encoding utf8 $LogFile }
 }
 Get-Content -LiteralPath $LogFile -Tail 35
 Write-Output "POINT7_LOCAL_BROWSER_EXIT=$code"
}finally{
 $owned=docker inspect --format '{{index .Config.Labels "account-express-point7-owner"}}' $cid
 if($owned -eq $container){docker rm -f $cid | Out-Null; if($LASTEXITCODE -ne 0){$code=1}}else{Write-Output 'Ownership mismatch; cleanup stopped';$code=1}
}
exit $code
