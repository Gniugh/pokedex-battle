Set WshShell = CreateObject("WScript.Shell")
Set fso = CreateObject("Scripting.FileSystemObject")

projectDir = fso.GetParentFolderName(WScript.ScriptFullName)
serverScript = projectDir & "\pokedex_server.js"
serverUrl = "http://localhost:7788"

On Error Resume Next
WshShell.Run "cmd /c node --version > nul 2>&1", 0, True
If Err.Number <> 0 Then
    MsgBox "Node.js not found. Please install Node.js from https://nodejs.org first.", 16, "Pokemon Pokedex"
    WScript.Quit
End If
On Error GoTo 0

Dim http
Set http = CreateObject("MSXML2.XMLHTTP")
On Error Resume Next
http.Open "GET", serverUrl, False
http.Send
Dim running
running = (Err.Number = 0 And http.Status = 200)
On Error GoTo 0

If Not running Then
    WshShell.Run "cmd /c cd /d """ & projectDir & """ && node pokedex_server.js", 0, False
    WScript.Sleep 2000
End If

WshShell.Run "cmd /c start """" """ & serverUrl & """", 0, False

Set WshShell = Nothing
Set fso = Nothing
