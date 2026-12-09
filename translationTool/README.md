# Kobo Taiwanese (POJ) XML Translation Tool

A lightweight, pure-frontend web tool for quickly browsing and translating every `.xml` file inside `kobo-taiwanese-poj/translation/contexts`.

## How to Use

### Option 1: Direct Save to Disk (Recommended — Chrome / Edge)
Because browsers require a local origin (`http://localhost`) for the File System Access API (`showDirectoryPicker`) to save edits directly back to your `.xml` files:

```powershell
cd translationTool
python -m http.server 8000
```
Then open `http://localhost:8000` in Chrome or Edge, click **Open `contexts` Folder**, and select `kobo-taiwanese-poj\translation\contexts`.

- Edits are **auto-saved** directly to the `.xml` files (can be toggled off in the top bar).
- XML formatting (4-space indentation, no XML declaration, entity escaping) matches `sort-contexts.py` and `build-translations.py`.

### Option 2: Open Directly (`index.html`)
You can double-click `index.html` directly. If your browser restricts direct folder writes on `file://`, it will automatically fall back to folder-read + download mode so you can still edit and download modified `.xml` files.

## Keyboard Shortcuts

| Shortcut | Action |
| --- | --- |
| `Ctrl + Enter` / `Alt + ↓` | Next string (auto-advances to next XML file) |
| `Ctrl + Shift + Enter` / `Alt + ↑` | Previous string |
| `Ctrl + S` | Save current `.xml` file |
| `Ctrl + Shift + S` | Save all modified `.xml` files |
| `Alt + N` | Jump to next empty translation across all files |
| `Ctrl + Shift + C` | Copy original text into the translation box |
| `Esc` | Clear global search |
