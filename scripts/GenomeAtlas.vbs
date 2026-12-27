' Windowless launcher for the GenomeAtlas desktop app.
' Runs launch-genomeatlas.ps1 hidden so no console window flashes.
Option Explicit

Dim fso, shell, scriptDir, ps1, cmd
Set fso = CreateObject("Scripting.FileSystemObject")
Set shell = CreateObject("WScript.Shell")

scriptDir = fso.GetParentFolderName(WScript.ScriptFullName)
ps1 = fso.BuildPath(scriptDir, "launch-genomeatlas.ps1")

If Not fso.FileExists(ps1) Then
  MsgBox "GenomeAtlas launcher not found:" & vbCrLf & ps1, vbCritical, "GenomeAtlas"
  WScript.Quit 1
End If

cmd = "powershell.exe -NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -File """ & ps1 & """"
shell.Run cmd, 0, False
