(() => {
  'use strict';

  // POJ frequently used characters & combining marks
  const POJ_CHARS = [
    'o\u0358', 'O\u0358', 'ⁿ',
    'á', 'à', 'â', 'ā', 'a\u030D',
    'é', 'è', 'ê', 'ē', 'e\u030D',
    'í', 'ì', 'î', 'ī', 'i\u030D',
    'ó', 'ò', 'ô', 'ō', 'o\u030D',
    'ú', 'ù', 'û', 'ū', 'u\u030D',
    'm\u030D', 'n\u030D', '·', '—'
  ];

  // Application State
  const state = {
    dirHandle: null,          // FileSystemDirectoryHandle if read/write supported
    canWriteDirectly: false,  // true when using File System Access API
    folderName: '',
    files: [],                // Array of FileRecord
    selectedFileIndex: -1,
    selectedEntryIndex: -1,
    fileFilter: 'all',        // all | empty | same | modified
    fileSearchQuery: '',
    entryFilter: 'all',       // all | empty | same | modified
    entrySearchQuery: '',
    globalSearchQuery: '',
    autoSave: true,
    autoSaveTimer: null,
  };

  // DOM Elements
  const el = {
    folderStatus: document.getElementById('folderStatus'),
    globalSearch: document.getElementById('globalSearch'),
    clearGlobalSearch: document.getElementById('clearGlobalSearch'),
    autoSaveToggle: document.getElementById('autoSaveToggle'),
    openFolderBtn: document.getElementById('openFolderBtn'),
    welcomeOpenBtn: document.getElementById('welcomeOpenBtn'),
    saveAllBtn: document.getElementById('saveAllBtn'),
    dirtyBadge: document.getElementById('dirtyBadge'),
    themeToggleBtn: document.getElementById('themeToggleBtn'),
    fallbackFolderInput: document.getElementById('fallbackFolderInput'),

    statsFiles: document.getElementById('statsFiles'),
    statsMessages: document.getElementById('statsMessages'),
    statsTranslated: document.getElementById('statsTranslated'),
    statsEmpty: document.getElementById('statsEmpty'),
    progressFill: document.getElementById('progressFill'),

    fileSearch: document.getElementById('fileSearch'),
    fileFilterPills: document.getElementById('fileFilterPills'),
    fileList: document.getElementById('fileList'),

    welcomePane: document.getElementById('welcomePane'),
    editorWorkspace: document.getElementById('editorWorkspace'),

    currentFileName: document.getElementById('currentFileName'),
    currentContextName: document.getElementById('currentContextName'),
    currentEntryCounter: document.getElementById('currentEntryCounter'),
    currentFileDirty: document.getElementById('currentFileDirty'),

    prevEntryBtn: document.getElementById('prevEntryBtn'),
    nextEntryBtn: document.getElementById('nextEntryBtn'),
    nextEmptyBtn: document.getElementById('nextEmptyBtn'),
    saveFileBtn: document.getElementById('saveFileBtn'),

    entryMetaBar: document.getElementById('entryMetaBar'),
    sourceTextarea: document.getElementById('sourceTextarea'),
    translationTextarea: document.getElementById('translationTextarea'),
    numerusBadge: document.getElementById('numerusBadge'),
    extraNumerusContainer: document.getElementById('extraNumerusContainer'),
    charCount: document.getElementById('charCount'),
    copySourceBtn: document.getElementById('copySourceBtn'),
    clearTranslationBtn: document.getElementById('clearTranslationBtn'),
    placeholderBar: document.getElementById('placeholderBar'),
    placeholderButtons: document.getElementById('placeholderButtons'),
    pojButtons: document.getElementById('pojButtons'),

    entriesListTitle: document.getElementById('entriesListTitle'),
    entriesCountBadge: document.getElementById('entriesCountBadge'),
    entrySearch: document.getElementById('entrySearch'),
    entryFilterPills: document.getElementById('entryFilterPills'),
    entriesList: document.getElementById('entriesList'),

    toastContainer: document.getElementById('toastContainer'),
  };

  // ---------- Utilities ----------

  function showToast(message, type = 'success', duration = 2400) {
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.textContent = message;
    el.toastContainer.appendChild(toast);
    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transition = 'opacity 0.2s';
      setTimeout(() => toast.remove(), 220);
    }, duration);
  }

  function escapeXmlText(str) {
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }

  function escapeXmlAttr(str) {
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function serializeElement(node, indentLevel = 0) {
    const indent = '    '.repeat(indentLevel);
    const tag = node.tagName;

    let attrStr = '';
    if (node.attributes && node.attributes.length > 0) {
      for (const attr of node.attributes) {
        attrStr += ` ${attr.name}="${escapeXmlAttr(attr.value)}"`;
      }
    }

    const elementChildren = Array.from(node.childNodes).filter(
      (c) => c.nodeType === Node.ELEMENT_NODE
    );

    if (elementChildren.length > 0) {
      const inner = elementChildren
        .map((child) => serializeElement(child, indentLevel + 1))
        .join('\n');
      return `${indent}<${tag}${attrStr}>\n${inner}\n${indent}</${tag}>`;
    }

    const text = node.textContent || '';
    if (text === '' && tag !== 'translation' && tag !== 'source' && tag !== 'numerusform') {
      return `${indent}<${tag}${attrStr}/>`;
    }
    return `${indent}<${tag}${attrStr}>${escapeXmlText(text)}</${tag}>`;
  }

  function serializeFileRecord(fileRec) {
    // Sync all entry translations back into XML DOM
    for (const entry of fileRec.entries) {
      const msgEl = entry.msgEl;
      let trEl = msgEl.querySelector(':scope > translation');
      if (!trEl) {
        trEl = fileRec.doc.createElement('translation');
        msgEl.appendChild(trEl);
      }

      if (entry.isNumerus) {
        const forms = Array.from(trEl.querySelectorAll(':scope > numerusform'));
        entry.translations.forEach((val, idx) => {
          if (forms[idx]) {
            forms[idx].textContent = val;
          } else {
            const nf = fileRec.doc.createElement('numerusform');
            nf.textContent = val;
            trEl.appendChild(nf);
          }
        });
        if (entry.translations.some((t) => t.trim() !== '')) {
          trEl.removeAttribute('type');
        }
      } else {
        const val = entry.translations[0] ?? '';
        trEl.textContent = val;
        if (val.trim() !== '') {
          trEl.removeAttribute('type');
        }
      }
    }

    return serializeElement(fileRec.doc.documentElement, 0) + '\n';
  }

  function parseXmlFile(fileName, xmlText, fileHandle = null) {
    const parser = new DOMParser();
    const doc = parser.parseFromString(xmlText, 'application/xml');
    const parseError = doc.querySelector('parsererror');
    if (parseError) {
      console.error(`XML parse error in ${fileName}:`, parseError.textContent);
      return null;
    }

    const root = doc.documentElement;
    const contextName = root.querySelector(':scope > name')?.textContent?.trim() || fileName.replace(/\.xml$/i, '');
    const msgNodes = Array.from(root.querySelectorAll(':scope > message'));

    const entries = msgNodes.map((msgEl, idx) => {
      const sourceEl = msgEl.querySelector(':scope > source');
      const trEl = msgEl.querySelector(':scope > translation');
      const commentEl = msgEl.querySelector(':scope > comment');
      const extraCommentEl = msgEl.querySelector(':scope > extracomment');
      const translatorCommentEl = msgEl.querySelector(':scope > translatorcomment');

      const source = sourceEl ? sourceEl.textContent : '';
      const numerusForms = trEl ? Array.from(trEl.querySelectorAll(':scope > numerusform')) : [];
      const isNumerus = msgEl.getAttribute('numerus') === 'yes' || numerusForms.length > 0;

      let translations;
      if (isNumerus) {
        translations = numerusForms.length > 0
          ? numerusForms.map((nf) => nf.textContent)
          : [trEl ? trEl.textContent : ''];
      } else {
        translations = [trEl ? trEl.textContent : ''];
      }

      return {
        index: idx,
        msgEl,
        source,
        translations: [...translations],
        originalTranslations: [...translations],
        isNumerus,
        comment: commentEl?.textContent?.trim() || '',
        extracomment: extraCommentEl?.textContent?.trim() || '',
        translatorcomment: translatorCommentEl?.textContent?.trim() || '',
        edited: false,
      };
    });

    return {
      name: fileName,
      contextName,
      handle: fileHandle,
      doc,
      entries,
      dirty: false,
    };
  }

  function getEntryStatus(entry) {
    const primary = entry.translations[0] ?? '';
    if (entry.edited) return 'edited';
    if (primary.trim() === '') return 'empty';
    if (primary === entry.source) return 'same';
    return 'done';
  }

  function fileHasEmpty(fileRec) {
    return fileRec.entries.some((e) => (e.translations[0] ?? '').trim() === '');
  }

  function fileHasSame(fileRec) {
    return fileRec.entries.some(
      (e) => (e.translations[0] ?? '').trim() !== '' && e.translations[0] === e.source
    );
  }

  function extractPlaceholders(source) {
    const matches = new Set();
    const regex = /%[0-9n]|%[a-zA-Z]|<\/?[a-zA-Z][^>]*>|\\n/g;
    let m;
    while ((m = regex.exec(source)) !== null) {
      matches.add(m[0]);
    }
    return Array.from(matches);
  }

  function insertAtCursor(textarea, text) {
    const start = textarea.selectionStart ?? textarea.value.length;
    const end = textarea.selectionEnd ?? textarea.value.length;
    const before = textarea.value.slice(0, start);
    const after = textarea.value.slice(end);
    textarea.value = before + text + after;
    const nextPos = start + text.length;
    textarea.focus();
    textarea.setSelectionRange(nextPos, nextPos);
    textarea.dispatchEvent(new Event('input', { bubbles: true }));
  }

  // ---------- Folder Loading ----------

  async function openFolder() {
    if (typeof window.showDirectoryPicker === 'function') {
      try {
        const dirHandle = await window.showDirectoryPicker({ mode: 'readwrite' });
        await loadFromDirectoryHandle(dirHandle);
        return;
      } catch (err) {
        if (err && err.name === 'AbortError') return;
        // Fallback if SecurityError (e.g. file:// origin) or unsupported
        console.warn('showDirectoryPicker failed, falling back to file input:', err);
        showToast('Direct folder write unavailable here — opening in read/download mode.', 'warn', 3500);
      }
    }
    el.fallbackFolderInput.value = '';
    el.fallbackFolderInput.click();
  }

  async function loadFromDirectoryHandle(dirHandle) {
    const fileHandles = [];
    for await (const entry of dirHandle.values()) {
      if (entry.kind === 'file' && entry.name.toLowerCase().endsWith('.xml')) {
        fileHandles.push(entry);
      }
    }
    fileHandles.sort((a, b) => a.name.localeCompare(b.name, undefined, { sensitivity: 'base' }));

    if (fileHandles.length === 0) {
      showToast('No .xml files found in the selected folder.', 'error', 3500);
      return;
    }

    el.folderStatus.textContent = `Loading ${fileHandles.length} XML files...`;

    const loaded = [];
    for (const handle of fileHandles) {
      const file = await handle.getFile();
      const text = await file.text();
      const rec = parseXmlFile(handle.name, text, handle);
      if (rec) loaded.push(rec);
    }

    state.dirHandle = dirHandle;
    state.canWriteDirectly = true;
    state.folderName = dirHandle.name;
    finishFolderLoad(loaded);
    showToast(`Loaded ${loaded.length} XML files (direct save enabled).`, 'success');
  }

  async function loadFromFallbackInput(fileList) {
    const xmlFiles = Array.from(fileList)
      .filter((f) => f.name.toLowerCase().endsWith('.xml'))
      .sort((a, b) => a.name.localeCompare(b.name, undefined, { sensitivity: 'base' }));

    if (xmlFiles.length === 0) {
      showToast('No .xml files found in the selected folder.', 'error', 3500);
      return;
    }

    el.folderStatus.textContent = `Loading ${xmlFiles.length} XML files...`;

    const loaded = [];
    for (const file of xmlFiles) {
      const text = await file.text();
      const rec = parseXmlFile(file.name, text, null);
      if (rec) loaded.push(rec);
    }

    const firstPath = xmlFiles[0].webkitRelativePath || '';
    state.dirHandle = null;
    state.canWriteDirectly = false;
    state.folderName = firstPath.split('/')[0] || 'contexts';
    finishFolderLoad(loaded);
    showToast(`Loaded ${loaded.length} XML files (download mode).`, 'warn', 3500);
  }

  function finishFolderLoad(loadedFiles) {
    state.files = loadedFiles;
    state.selectedFileIndex = loadedFiles.length > 0 ? 0 : -1;
    state.selectedEntryIndex = loadedFiles[0]?.entries.length > 0 ? 0 : -1;
    state.globalSearchQuery = '';
    el.globalSearch.value = '';
    el.clearGlobalSearch.classList.add('hidden');

    const modeLabel = state.canWriteDirectly ? 'Direct Save' : 'Download Mode';
    el.folderStatus.textContent = `${state.folderName} • ${loadedFiles.length} files (${modeLabel})`;

    el.welcomePane.classList.add('hidden');
    el.editorWorkspace.classList.remove('hidden');

    updateGlobalStats();
    renderFileList();
    renderEntriesList();
    renderActiveEditor(false);
  }

  // ---------- Saving ----------

  async function saveFile(fileRec, silent = false) {
    if (!fileRec) return false;
    const xmlContent = serializeFileRecord(fileRec);

    if (state.canWriteDirectly && fileRec.handle) {
      try {
        const writable = await fileRec.handle.createWritable();
        await writable.write(xmlContent);
        await writable.close();
        fileRec.dirty = false;
        for (const e of fileRec.entries) {
          e.originalTranslations = [...e.translations];
          e.edited = false;
        }
        updateDirtyIndicators();
        renderFileList();
        if (fileRec === state.files[state.selectedFileIndex]) {
          renderEntriesList();
        }
        if (!silent) showToast(`Saved ${fileRec.name}`, 'success', 1600);
        return true;
      } catch (err) {
        console.error('Failed to save file:', err);
        showToast(`Failed to save ${fileRec.name}: ${err.message}`, 'error', 4000);
        return false;
      }
    } else {
      // Fallback: download the XML file
      const blob = new Blob([xmlContent], { type: 'application/xml;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = fileRec.name;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);

      fileRec.dirty = false;
      updateDirtyIndicators();
      renderFileList();
      if (!silent) showToast(`Downloaded ${fileRec.name}`, 'success', 1800);
      return true;
    }
  }

  async function saveAllDirty() {
    const dirtyFiles = state.files.filter((f) => f.dirty);
    if (dirtyFiles.length === 0) return;

    let savedCount = 0;
    for (const fileRec of dirtyFiles) {
      const ok = await saveFile(fileRec, true);
      if (ok) savedCount++;
    }
    showToast(
      state.canWriteDirectly
        ? `Saved ${savedCount} XML file(s) to disk.`
        : `Downloaded ${savedCount} modified XML file(s).`,
      'success'
    );
  }

  function scheduleAutoSave(fileRec) {
    if (!state.autoSave || !state.canWriteDirectly || !fileRec) return;
    clearTimeout(state.autoSaveTimer);
    state.autoSaveTimer = setTimeout(() => {
      if (fileRec.dirty) {
        saveFile(fileRec, true);
      }
    }, 600);
  }

  // ---------- Rendering ----------

  function updateGlobalStats() {
    let totalStrings = 0;
    let emptyStrings = 0;
    let translatedStrings = 0;

    for (const f of state.files) {
      for (const e of f.entries) {
        totalStrings++;
        if ((e.translations[0] ?? '').trim() === '') {
          emptyStrings++;
        } else {
          translatedStrings++;
        }
      }
    }

    const pct = totalStrings > 0 ? Math.round((translatedStrings / totalStrings) * 100) : 0;
    el.statsFiles.textContent = `${state.files.length} files`;
    el.statsMessages.textContent = `${totalStrings.toLocaleString()} strings`;
    el.statsTranslated.textContent = `${translatedStrings.toLocaleString()} filled (${pct}%)`;
    el.statsEmpty.textContent = `${emptyStrings.toLocaleString()} empty`;
    el.progressFill.style.width = `${pct}%`;

    updateDirtyIndicators();
  }

  function updateDirtyIndicators() {
    const dirtyCount = state.files.filter((f) => f.dirty).length;
    el.saveAllBtn.disabled = dirtyCount === 0;
    if (dirtyCount > 0) {
      el.dirtyBadge.textContent = String(dirtyCount);
      el.dirtyBadge.classList.remove('hidden');
    } else {
      el.dirtyBadge.classList.add('hidden');
    }

    const currentFile = state.files[state.selectedFileIndex];
    if (currentFile && currentFile.dirty) {
      el.currentFileDirty.classList.remove('hidden');
      el.saveFileBtn.disabled = false;
    } else {
      el.currentFileDirty.classList.add('hidden');
      el.saveFileBtn.disabled = true;
    }
  }

  function renderFileList() {
    const q = state.fileSearchQuery.trim().toLowerCase();
    const filter = state.fileFilter;

    const frag = document.createDocumentFragment();
    let visibleCount = 0;

    state.files.forEach((f, idx) => {
      if (q && !f.name.toLowerCase().includes(q) && !f.contextName.toLowerCase().includes(q)) {
        return;
      }
      if (filter === 'empty' && !fileHasEmpty(f)) return;
      if (filter === 'same' && !fileHasSame(f)) return;
      if (filter === 'modified' && !f.dirty) return;

      visibleCount++;
      const item = document.createElement('div');
      item.className = 'file-item' + (idx === state.selectedFileIndex ? ' active' : '');
      item.dataset.fileIndex = String(idx);

      const nameSpan = document.createElement('span');
      nameSpan.className = 'file-item-name';
      nameSpan.textContent = f.name;
      nameSpan.title = `${f.name} (${f.entries.length} strings)`;

      const metaSpan = document.createElement('span');
      metaSpan.className = 'file-item-meta';

      const countSpan = document.createElement('span');
      countSpan.textContent = String(f.entries.length);
      metaSpan.appendChild(countSpan);

      const dot = document.createElement('span');
      if (f.dirty) {
        dot.className = 'dot dot-dirty';
        dot.title = 'Unsaved changes';
      } else if (fileHasEmpty(f)) {
        dot.className = 'dot dot-empty';
        dot.title = 'Has empty translations';
      } else {
        dot.className = 'dot dot-ok';
        dot.title = 'All filled';
      }
      metaSpan.appendChild(dot);

      item.appendChild(nameSpan);
      item.appendChild(metaSpan);
      frag.appendChild(item);
    });

    el.fileList.innerHTML = '';
    if (visibleCount === 0) {
      el.fileList.innerHTML = '<div class="empty-state-small">No matching XML files.</div>';
    } else {
      el.fileList.appendChild(frag);
    }
  }

  function renderEntriesList() {
    const globalQ = state.globalSearchQuery.trim().toLowerCase();
    const frag = document.createDocumentFragment();

    if (globalQ) {
      // Global Search across ALL XML files
      const matches = [];
      const MAX_RESULTS = 300;

      outer:
      for (let fi = 0; fi < state.files.length; fi++) {
        const f = state.files[fi];
        for (let ei = 0; ei < f.entries.length; ei++) {
          const e = f.entries[ei];
          const trText = e.translations.join('\n').toLowerCase();
          if (e.source.toLowerCase().includes(globalQ) || trText.includes(globalQ)) {
            matches.push({ fi, ei, file: f, entry: e });
            if (matches.length >= MAX_RESULTS) break outer;
          }
        }
      }

      el.entriesListTitle.textContent = `Global Search Results`;
      el.entriesCountBadge.textContent =
        matches.length >= MAX_RESULTS ? `${MAX_RESULTS}+` : String(matches.length);

      for (const m of matches) {
        frag.appendChild(createEntryRow(m.fi, m.ei, m.entry, m.file.name));
      }

      el.entriesList.innerHTML = '';
      if (matches.length === 0) {
        el.entriesList.innerHTML = '<div class="empty-state-small">No strings matched your global search.</div>';
      } else {
        el.entriesList.appendChild(frag);
      }
      return;
    }

    // Current file mode
    const fileRec = state.files[state.selectedFileIndex];
    if (!fileRec) {
      el.entriesList.innerHTML = '';
      el.entriesCountBadge.textContent = '0';
      return;
    }

    const q = state.entrySearchQuery.trim().toLowerCase();
    const filter = state.entryFilter;
    let count = 0;

    fileRec.entries.forEach((entry, ei) => {
      const trJoined = entry.translations.join('\n');
      if (q && !entry.source.toLowerCase().includes(q) && !trJoined.toLowerCase().includes(q)) {
        return;
      }

      const status = getEntryStatus(entry);
      if (filter === 'empty' && status !== 'empty') return;
      if (filter === 'same' && status !== 'same') return;
      if (filter === 'modified' && !entry.edited) return;

      count++;
      frag.appendChild(createEntryRow(state.selectedFileIndex, ei, entry, null));
    });

    el.entriesListTitle.textContent = `Messages in ${fileRec.name}`;
    el.entriesCountBadge.textContent = String(count);

    el.entriesList.innerHTML = '';
    if (count === 0) {
      el.entriesList.innerHTML = '<div class="empty-state-small">No messages match the current filter.</div>';
    } else {
      el.entriesList.appendChild(frag);
    }
  }

  function createEntryRow(fi, ei, entry, showFileName) {
    const row = document.createElement('div');
    const isActive = fi === state.selectedFileIndex && ei === state.selectedEntryIndex;
    row.className = 'entry-row' + (isActive ? ' active' : '');
    row.dataset.fileIndex = String(fi);
    row.dataset.entryIndex = String(ei);

    const idxCell = document.createElement('div');
    idxCell.className = 'col-idx';
    idxCell.textContent = `#${ei + 1}`;

    const srcCell = document.createElement('div');
    srcCell.className = 'col-source';
    if (showFileName) {
      const tag = document.createElement('div');
      tag.className = 'global-file-tag';
      tag.textContent = showFileName;
      srcCell.appendChild(tag);
      srcCell.appendChild(document.createTextNode('\n' + entry.source));
    } else {
      srcCell.textContent = entry.source;
    }

    const trCell = document.createElement('div');
    const primaryTr = entry.translations[0] ?? '';
    trCell.className = 'col-trans' + (primaryTr.trim() === '' ? ' is-empty' : '');
    trCell.textContent = primaryTr.trim() === '' ? '(empty)' : primaryTr;

    const statusCell = document.createElement('div');
    statusCell.className = 'col-status';
    statusCell.appendChild(createStatusBadge(getEntryStatus(entry)));

    row.appendChild(idxCell);
    row.appendChild(srcCell);
    row.appendChild(trCell);
    row.appendChild(statusCell);
    return row;
  }

  function createStatusBadge(status) {
    const span = document.createElement('span');
    span.className = `status-tag status-${status}`;
    const labels = {
      done: 'Filled',
      empty: 'Empty',
      same: 'Same',
      edited: 'Edited',
    };
    span.textContent = labels[status] || status;
    return span;
  }

  function updateRowInPlace(fi, ei) {
    const row = el.entriesList.querySelector(
      `.entry-row[data-file-index="${fi}"][data-entry-index="${ei}"]`
    );
    if (!row) return;
    const entry = state.files[fi]?.entries[ei];
    if (!entry) return;

    const trCell = row.querySelector('.col-trans');
    const primaryTr = entry.translations[0] ?? '';
    trCell.className = 'col-trans' + (primaryTr.trim() === '' ? ' is-empty' : '');
    trCell.textContent = primaryTr.trim() === '' ? '(empty)' : primaryTr;

    const statusCell = row.querySelector('.col-status');
    statusCell.innerHTML = '';
    statusCell.appendChild(createStatusBadge(getEntryStatus(entry)));
  }

  function renderActiveEditor(focusTranslation = true) {
    const fileRec = state.files[state.selectedFileIndex];
    const entry = fileRec?.entries[state.selectedEntryIndex];

    if (!fileRec || !entry) {
      el.currentFileName.textContent = '—';
      el.currentContextName.textContent = 'context';
      el.currentEntryCounter.textContent = '0 / 0';
      el.sourceTextarea.value = '';
      el.translationTextarea.value = '';
      el.charCount.textContent = '0 chars';
      el.entryMetaBar.classList.add('hidden');
      el.placeholderBar.classList.add('hidden');
      el.numerusBadge.classList.add('hidden');
      el.extraNumerusContainer.classList.add('hidden');
      updateDirtyIndicators();
      return;
    }

    el.currentFileName.textContent = fileRec.name;
    el.currentContextName.textContent = fileRec.contextName;
    el.currentEntryCounter.textContent = `${state.selectedEntryIndex + 1} / ${fileRec.entries.length}`;

    // Metadata / comments
    const metaParts = [];
    if (entry.comment) metaParts.push(`Comment: ${entry.comment}`);
    if (entry.extracomment) metaParts.push(`Extra: ${entry.extracomment}`);
    if (entry.translatorcomment) metaParts.push(`Translator: ${entry.translatorcomment}`);
    if (metaParts.length > 0) {
      el.entryMetaBar.textContent = metaParts.join('  •  ');
      el.entryMetaBar.classList.remove('hidden');
    } else {
      el.entryMetaBar.classList.add('hidden');
    }

    // Textarea 1: Source
    el.sourceTextarea.value = entry.source;

    // Placeholders helper
    const tokens = extractPlaceholders(entry.source);
    if (tokens.length > 0) {
      el.placeholderButtons.innerHTML = '';
      for (const tok of tokens) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'helper-chip token-chip';
        btn.textContent = tok;
        btn.title = `Insert ${tok}`;
        btn.addEventListener('click', () => insertAtCursor(el.translationTextarea, tok));
        el.placeholderButtons.appendChild(btn);
      }
      el.placeholderBar.classList.remove('hidden');
    } else {
      el.placeholderBar.classList.add('hidden');
    }

    // Textarea 2: Translation
    el.translationTextarea.value = entry.translations[0] ?? '';
    el.charCount.textContent = `${el.translationTextarea.value.length} chars`;

    // Handle plural (<numerusform>) if present
    if (entry.isNumerus) {
      el.numerusBadge.classList.remove('hidden');
      if (entry.translations.length > 1) {
        el.extraNumerusContainer.innerHTML = '';
        for (let i = 1; i < entry.translations.length; i++) {
          const wrap = document.createElement('div');
          const lbl = document.createElement('label');
          lbl.textContent = `Plural form #${i + 1}`;
          const ta = document.createElement('textarea');
          ta.className = 'editor-textarea translation-textarea';
          ta.value = entry.translations[i] ?? '';
          ta.spellcheck = false;
          ta.addEventListener('input', () => handleTranslationInput(i, ta.value));
          wrap.appendChild(lbl);
          wrap.appendChild(ta);
          el.extraNumerusContainer.appendChild(wrap);
        }
        el.extraNumerusContainer.classList.remove('hidden');
      } else {
        el.extraNumerusContainer.classList.add('hidden');
      }
    } else {
      el.numerusBadge.classList.add('hidden');
      el.extraNumerusContainer.classList.add('hidden');
    }

    updateDirtyIndicators();

    // Highlight active row and scroll it into view
    el.entriesList.querySelectorAll('.entry-row.active').forEach((r) => r.classList.remove('active'));
    const activeRow = el.entriesList.querySelector(
      `.entry-row[data-file-index="${state.selectedFileIndex}"][data-entry-index="${state.selectedEntryIndex}"]`
    );
    if (activeRow) {
      activeRow.classList.add('active');
      activeRow.scrollIntoView({ block: 'nearest' });
    }

    if (focusTranslation) {
      el.translationTextarea.focus();
      const len = el.translationTextarea.value.length;
      el.translationTextarea.setSelectionRange(len, len);
    }
  }

  function handleTranslationInput(formIndex, newValue) {
    const fileRec = state.files[state.selectedFileIndex];
    const entry = fileRec?.entries[state.selectedEntryIndex];
    if (!fileRec || !entry) return;

    entry.translations[formIndex] = newValue;
    entry.edited = entry.translations.some((v, idx) => v !== (entry.originalTranslations[idx] ?? ''));
    fileRec.dirty = fileRec.entries.some((e) => e.edited);

    if (formIndex === 0) {
      el.charCount.textContent = `${newValue.length} chars`;
    }

    updateRowInPlace(state.selectedFileIndex, state.selectedEntryIndex);
    updateGlobalStats();
    scheduleAutoSave(fileRec);
  }

  // ---------- Selection & Navigation ----------

  function selectFile(fileIndex, entryIndex = 0, focusTranslation = true) {
    if (fileIndex < 0 || fileIndex >= state.files.length) return;

    // Flush auto-save on previous file if dirty
    const prevFile = state.files[state.selectedFileIndex];
    if (prevFile && prevFile.dirty && state.autoSave && state.canWriteDirectly) {
      saveFile(prevFile, true);
    }

    state.selectedFileIndex = fileIndex;
    const f = state.files[fileIndex];
    state.selectedEntryIndex = f.entries.length > 0
      ? Math.max(0, Math.min(entryIndex, f.entries.length - 1))
      : -1;

    renderFileList();
    renderEntriesList();
    renderActiveEditor(focusTranslation);

    // Keep selected file visible in sidebar
    const activeFileEl = el.fileList.querySelector(`.file-item[data-file-index="${fileIndex}"]`);
    if (activeFileEl) activeFileEl.scrollIntoView({ block: 'nearest' });
  }

  function selectEntry(fileIndex, entryIndex, focusTranslation = true) {
    if (fileIndex !== state.selectedFileIndex) {
      // Switching file (e.g. from global search)
      const prevFile = state.files[state.selectedFileIndex];
      if (prevFile && prevFile.dirty && state.autoSave && state.canWriteDirectly) {
        saveFile(prevFile, true);
      }
      state.selectedFileIndex = fileIndex;
      state.selectedEntryIndex = entryIndex;
      renderFileList();
      if (!state.globalSearchQuery.trim()) {
        renderEntriesList();
      }
      renderActiveEditor(focusTranslation);
      return;
    }

    state.selectedEntryIndex = entryIndex;
    renderActiveEditor(focusTranslation);
  }

  function stepEntry(delta) {
    if (state.files.length === 0) return;

    // If global search is active, navigate within visible rows
    if (state.globalSearchQuery.trim()) {
      const rows = Array.from(el.entriesList.querySelectorAll('.entry-row'));
      if (rows.length === 0) return;
      const curIdx = rows.findIndex(
        (r) =>
          Number(r.dataset.fileIndex) === state.selectedFileIndex &&
          Number(r.dataset.entryIndex) === state.selectedEntryIndex
      );
      const nextRow = rows[Math.max(0, Math.min(rows.length - 1, curIdx + delta))];
      if (nextRow) {
        selectEntry(Number(nextRow.dataset.fileIndex), Number(nextRow.dataset.entryIndex), true);
      }
      return;
    }

    let fi = state.selectedFileIndex;
    let ei = state.selectedEntryIndex + delta;

    if (ei >= state.files[fi].entries.length) {
      // Advance to next non-empty file
      let nextFi = fi + 1;
      while (nextFi < state.files.length && state.files[nextFi].entries.length === 0) {
        nextFi++;
      }
      if (nextFi < state.files.length) {
        selectFile(nextFi, 0, true);
        showToast(`Next file: ${state.files[nextFi].name}`, 'success', 1200);
      } else {
        showToast('Reached the last string of the last file!', 'warn', 1800);
      }
      return;
    }

    if (ei < 0) {
      let prevFi = fi - 1;
      while (prevFi >= 0 && state.files[prevFi].entries.length === 0) {
        prevFi--;
      }
      if (prevFi >= 0) {
        selectFile(prevFi, state.files[prevFi].entries.length - 1, true);
        showToast(`Previous file: ${state.files[prevFi].name}`, 'success', 1200);
      }
      return;
    }

    selectEntry(fi, ei, true);
  }

  function jumpToNextEmpty() {
    if (state.files.length === 0) return;
    const totalFiles = state.files.length;
    const startFi = Math.max(0, state.selectedFileIndex);
    const startEi = state.selectedEntryIndex;

    for (let offset = 0; offset <= totalFiles; offset++) {
      const fi = (startFi + offset) % totalFiles;
      const f = state.files[fi];
      const beginEi = offset === 0 ? startEi + 1 : 0;
      const endEi = offset === totalFiles ? startEi : f.entries.length;

      for (let ei = beginEi; ei < endEi; ei++) {
        if ((f.entries[ei].translations[0] ?? '').trim() === '') {
          state.globalSearchQuery = '';
          el.globalSearch.value = '';
          el.clearGlobalSearch.classList.add('hidden');
          selectFile(fi, ei, true);
          return;
        }
      }
    }

    showToast('No empty translations found across all files!', 'success', 2200);
  }

  // ---------- Init POJ Bar & Theme ----------

  function initPojBar() {
    const frag = document.createDocumentFragment();
    for (const ch of POJ_CHARS) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'helper-chip';
      btn.textContent = ch;
      btn.title = `Insert "${ch}"`;
      btn.addEventListener('click', () => insertAtCursor(el.translationTextarea, ch));
      frag.appendChild(btn);
    }
    el.pojButtons.appendChild(frag);
  }

  function initTheme() {
    const saved = localStorage.getItem('kobo-poj-theme') || 'dark';
    applyTheme(saved);
  }

  function applyTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    el.themeToggleBtn.textContent = theme === 'dark' ? '☀' : '☾';
    localStorage.setItem('kobo-poj-theme', theme);
  }

  // ---------- Event Listeners ----------

  function bindEvents() {
    el.openFolderBtn.addEventListener('click', openFolder);
    el.welcomeOpenBtn.addEventListener('click', openFolder);
    el.fallbackFolderInput.addEventListener('change', (e) => {
      if (e.target.files && e.target.files.length > 0) {
        loadFromFallbackInput(e.target.files);
      }
    });

    el.saveFileBtn.addEventListener('click', () => saveFile(state.files[state.selectedFileIndex]));
    el.saveAllBtn.addEventListener('click', saveAllDirty);

    el.autoSaveToggle.addEventListener('change', (e) => {
      state.autoSave = e.target.checked;
    });

    el.themeToggleBtn.addEventListener('click', () => {
      const current = document.documentElement.getAttribute('data-theme');
      applyTheme(current === 'dark' ? 'light' : 'dark');
    });

    // Sidebar file search & filters
    el.fileSearch.addEventListener('input', (e) => {
      state.fileSearchQuery = e.target.value;
      renderFileList();
    });

    el.fileFilterPills.addEventListener('click', (e) => {
      const btn = e.target.closest('.pill');
      if (!btn) return;
      el.fileFilterPills.querySelectorAll('.pill').forEach((p) => p.classList.remove('active'));
      btn.classList.add('active');
      state.fileFilter = btn.dataset.filter;
      renderFileList();
    });

    el.fileList.addEventListener('click', (e) => {
      const item = e.target.closest('.file-item');
      if (!item) return;
      state.globalSearchQuery = '';
      el.globalSearch.value = '';
      el.clearGlobalSearch.classList.add('hidden');
      selectFile(Number(item.dataset.fileIndex), 0, true);
    });

    // Entry list search & filters
    el.entrySearch.addEventListener('input', (e) => {
      state.entrySearchQuery = e.target.value;
      renderEntriesList();
    });

    el.entryFilterPills.addEventListener('click', (e) => {
      const btn = e.target.closest('.pill');
      if (!btn) return;
      el.entryFilterPills.querySelectorAll('.pill').forEach((p) => p.classList.remove('active'));
      btn.classList.add('active');
      state.entryFilter = btn.dataset.filter;
      renderEntriesList();
    });

    el.entriesList.addEventListener('click', (e) => {
      const row = e.target.closest('.entry-row');
      if (!row) return;
      selectEntry(Number(row.dataset.fileIndex), Number(row.dataset.entryIndex), true);
    });

    // Global Search (debounced)
    let globalSearchTimer = null;
    el.globalSearch.addEventListener('input', (e) => {
      const val = e.target.value;
      el.clearGlobalSearch.classList.toggle('hidden', val === '');
      clearTimeout(globalSearchTimer);
      globalSearchTimer = setTimeout(() => {
        state.globalSearchQuery = val;
        renderEntriesList();
      }, 150);
    });

    el.clearGlobalSearch.addEventListener('click', () => {
      el.globalSearch.value = '';
      state.globalSearchQuery = '';
      el.clearGlobalSearch.classList.add('hidden');
      renderEntriesList();
    });

    // Editor controls
    el.translationTextarea.addEventListener('input', (e) => {
      handleTranslationInput(0, e.target.value);
    });

    el.copySourceBtn.addEventListener('click', () => {
      el.translationTextarea.value = el.sourceTextarea.value;
      handleTranslationInput(0, el.translationTextarea.value);
      el.translationTextarea.focus();
      showToast('Copied original text to translation', 'success', 1200);
    });

    el.clearTranslationBtn.addEventListener('click', () => {
      el.translationTextarea.value = '';
      handleTranslationInput(0, '');
      el.translationTextarea.focus();
    });

    el.prevEntryBtn.addEventListener('click', () => stepEntry(-1));
    el.nextEntryBtn.addEventListener('click', () => stepEntry(1));
    el.nextEmptyBtn.addEventListener('click', jumpToNextEmpty);

    // Keyboard Shortcuts
    document.addEventListener('keydown', (e) => {
      if (state.files.length === 0) return;

      // Ctrl+S / Ctrl+Shift+S
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        if (e.shiftKey) {
          saveAllDirty();
        } else {
          saveFile(state.files[state.selectedFileIndex]);
        }
        return;
      }

      // Ctrl+Enter / Ctrl+Shift+Enter
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
        e.preventDefault();
        stepEntry(e.shiftKey ? -1 : 1);
        return;
      }

      // Alt+ArrowDown / Alt+ArrowUp
      if (e.altKey && e.key === 'ArrowDown') {
        e.preventDefault();
        stepEntry(1);
        return;
      }
      if (e.altKey && e.key === 'ArrowUp') {
        e.preventDefault();
        stepEntry(-1);
        return;
      }

      // Alt+N: Next empty
      if (e.altKey && e.key.toLowerCase() === 'n') {
        e.preventDefault();
        jumpToNextEmpty();
        return;
      }

      // Ctrl+Shift+C: Copy source -> translation
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'c') {
        e.preventDefault();
        el.copySourceBtn.click();
        return;
      }

      // Escape: clear global search
      if (e.key === 'Escape' && state.globalSearchQuery) {
        el.clearGlobalSearch.click();
      }
    });

    // Warn before leaving if unsaved changes exist
    window.addEventListener('beforeunload', (e) => {
      if (state.files.some((f) => f.dirty)) {
        e.preventDefault();
        e.returnValue = '';
      }
    });
  }

  // Bootstrap
  initTheme();
  initPojBar();
  bindEvents();
})();
