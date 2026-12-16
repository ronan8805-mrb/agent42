param([string]$Only = "")
$ErrorActionPreference = "Stop"
$dir = Split-Path -Parent $MyInvocation.MyCommand.Path
$S = ", professional editorial photograph, realistic, natural light, shallow depth of field, rich colour, 35mm, in Ireland, no text, no logos, no watermark"
$map = Get-Content "$dir\p.json" -Raw | ConvertFrom-Json
$items = $map.PSObject.Properties | ForEach-Object { [pscustomobject]@{ id = $_.Name; prompt = $_.Value + $S } }
if ($Only) { $ids = $Only.Split(","); $items = $items | Where-Object { $ids -contains $_.id } }
$out = "C:\Users\User\Documents\ComfyUI\output\ansr_trades"
foreach ($it in $items) {
  if (-not $Only -and (Test-Path "$out\$($it.id)_00001_.png")) { continue }
  $seed = Get-Random -Maximum 2000000000
  $wf = @{
    "1" = @{ class_type = "UNETLoader"; inputs = @{ unet_name = "z_image_turbo_bf16.safetensors"; weight_dtype = "default" } }
    "2" = @{ class_type = "CLIPLoader"; inputs = @{ clip_name = "qwen_3_4b.safetensors"; type = "lumina2"; device = "default" } }
    "3" = @{ class_type = "VAELoader"; inputs = @{ vae_name = "ae.safetensors" } }
    "4" = @{ class_type = "ModelSamplingAuraFlow"; inputs = @{ model = @("1", 0); shift = 3 } }
    "5" = @{ class_type = "CLIPTextEncode"; inputs = @{ clip = @("2", 0); text = $it.prompt } }
    "6" = @{ class_type = "ConditioningZeroOut"; inputs = @{ conditioning = @("5", 0) } }
    "7" = @{ class_type = "EmptySD3LatentImage"; inputs = @{ width = 1216; height = 912; batch_size = 1 } }
    "8" = @{ class_type = "KSampler"; inputs = @{ model = @("4", 0); positive = @("5", 0); negative = @("6", 0); latent_image = @("7", 0); seed = $seed; steps = 9; cfg = 1; sampler_name = "res_multistep"; scheduler = "simple"; denoise = 1 } }
    "9" = @{ class_type = "VAEDecode"; inputs = @{ samples = @("8", 0); vae = @("3", 0) } }
    "10" = @{ class_type = "SaveImage"; inputs = @{ images = @("9", 0); filename_prefix = "ansr_trades/$($it.id)" } }
  }
  if ($Only -and (Test-Path "$out\$($it.id)_00001_.png")) { Move-Item "$out\$($it.id)_00001_.png" "$out\$($it.id)_old_$seed.png" -Force }
  $body = @{ prompt = $wf; client_id = "ansr" } | ConvertTo-Json -Depth 10
  $r = Invoke-RestMethod -Uri "http://127.0.0.1:8188/prompt" -Method Post -Body $body -ContentType "application/json"
  $pid2 = $r.prompt_id
  for ($i = 0; $i -lt 240; $i++) {
    Start-Sleep -Milliseconds 500
    $h = Invoke-RestMethod -Uri "http://127.0.0.1:8188/history/$pid2"
    if ($h.$pid2) { break }
  }
  "done $($it.id)"
}
"ALL DONE"
