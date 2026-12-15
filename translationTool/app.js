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
    globalSearchScope: 'both', // 'both' | 'source' | 'translation'
    autoSave: true,
    autoSaveTimers: new Map(),
  };

  // DOM Elements
  const el = {
    folderStatus: document.getElementById('folderStatus'),
    globalSearch: document.getElementById('globalSearch'),
    globalSearchScope: document.getElementById('globalSearchScope'),
    clearGlobalSearch: document.getElementById('clearGlobalSearch'),
    globalReplaceBar: document.getElementById('globalReplaceBar'),
    globalReplaceInput: document.getElementById('globalReplaceInput'),
    globalReplaceMatchCase: document.getElementById('globalReplaceMatchCase'),
    globalReplaceTranslatedOnly: document.getElementById('globalReplaceTranslatedOnly'),
    globalReplaceOneBtn: document.getElementById('globalReplaceOneBtn'),
    globalReplaceAllBtn: document.getElementById('globalReplaceAllBtn'),
    globalReplaceCount: document.getElementById('globalReplaceCount'),
    autoSaveToggle: document.getElementById('autoSaveToggle'),
    openFolderBtn: document.getElementById('openFolderBtn'),
    welcomeOpenBtn: document.getElementById('welcomeOpenBtn'),
    inconsistencyBtn: document.getElementById('inconsistencyBtn'),
    inconsistencyBadge: document.getElementById('inconsistencyBadge'),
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
    inconsistencyWorkspace: document.getElementById('inconsistencyWorkspace'),

    incBackBtn: document.getElementById('incBackBtn'),
    incSummaryPill: document.getElementById('incSummaryPill'),
    incScopeSelect: document.getElementById('incScopeSelect'),
    incPojImeToggle: document.getElementById('incPojImeToggle'),
    incRescanBtn: document.getElementById('incRescanBtn'),
    incSaveAllBtn: document.getElementById('incSaveAllBtn'),
    incDirtyBadge: document.getElementById('incDirtyBadge'),
    incTabs: document.getElementById('incTabs'),
    incCountSameSource: document.getElementById('incCountSameSource'),
    incCountGlossary: document.getElementById('incCountGlossary'),
    incCountIssues: document.getElementById('incCountIssues'),
    incIgnoreCaseWrap: document.getElementById('incIgnoreCaseWrap'),
    incIgnoreCase: document.getElementById('incIgnoreCase'),
    incFilterInput: document.getElementById('incFilterInput'),
    incTermToolbar: document.getElementById('incTermToolbar'),
    incTermQuery: document.getElementById('incTermQuery'),
    incClearTermBtn: document.getElementById('incClearTermBtn'),
    incFindPoj: document.getElementById('incFindPoj'),
    incReplacePoj: document.getElementById('incReplacePoj'),
    incPreserveCase: document.getElementById('incPreserveCase'),
    incBatchReplaceBtn: document.getElementById('incBatchReplaceBtn'),
    incGlossaryChips: document.getElementById('incGlossaryChips'),
    incToggleAddRuleBtn: document.getElementById('incToggleAddRuleBtn'),
    incAddRuleForm: document.getElementById('incAddRuleForm'),
    incNewRuleTerm: document.getElementById('incNewRuleTerm'),
    incNewRuleExpected: document.getElementById('incNewRuleExpected'),
    incSaveRuleBtn: document.getElementById('incSaveRuleBtn'),
    incCancelRuleBtn: document.getElementById('incCancelRuleBtn'),
    incResults: document.getElementById('incResults'),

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
    pojImeToggle: document.getElementById('pojImeToggle'),
    pojImeModeBadge: document.getElementById('pojImeModeBadge'),
    pojImeHint: document.getElementById('pojImeHint'),
    aiAssistantToggle: document.getElementById('aiAssistantToggle'),
    aiSuggestionBox: document.getElementById('aiSuggestionBox'),
    aiSuggestionText: document.getElementById('aiSuggestionText'),
    aiAcceptBtn: document.getElementById('aiAcceptBtn'),
    aiRegenBtn: document.getElementById('aiRegenBtn'),
    aiDismissBtn: document.getElementById('aiDismissBtn'),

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
    el.inconsistencyWorkspace.classList.add('hidden');
    el.editorWorkspace.classList.remove('hidden');
    if (el.inconsistencyBtn) {
      el.inconsistencyBtn.disabled = loadedFiles.length === 0;
    }

    updateGlobalStats();
    renderFileList();
    renderEntriesList();
    renderActiveEditor(false);
    refreshInconsistencyBadge();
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
    const prevTimer = state.autoSaveTimers.get(fileRec);
    if (prevTimer) clearTimeout(prevTimer);
    const timer = setTimeout(() => {
      state.autoSaveTimers.delete(fileRec);
      if (fileRec.dirty) {
        saveFile(fileRec, true);
      }
    }, 600);
    state.autoSaveTimers.set(fileRec, timer);
  }

  // ---------- Rendering ----------

  function updateGlobalStats() {
    let totalStrings = 0;
    let emptyStrings = 0;
    let sameStrings = 0;
    let modifiedStrings = 0;

    for (const f of state.files) {
      for (const e of f.entries) {
        totalStrings++;
        const primary = e.translations[0] ?? '';
        if (primary.trim() === '') {
          emptyStrings++;
        } else if (primary === e.source) {
          sameStrings++;
        } else {
          modifiedStrings++;
        }
      }
    }

    const pct = totalStrings > 0 ? Math.round((modifiedStrings / totalStrings) * 100) : 0;
    el.statsFiles.textContent = `${state.files.length} files`;
    el.statsMessages.textContent = `${totalStrings.toLocaleString()} strings`;
    el.statsTranslated.textContent = `${modifiedStrings.toLocaleString()} / ${totalStrings.toLocaleString()} modified (${pct}%)`;
    el.statsEmpty.textContent =
      emptyStrings > 0
        ? `${sameStrings.toLocaleString()} same · ${emptyStrings.toLocaleString()} empty`
        : `${sameStrings.toLocaleString()} same`;
    el.progressFill.style.width = `${totalStrings > 0 ? (modifiedStrings / totalStrings) * 100 : 0}%`;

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

    if (el.incSaveAllBtn && el.incDirtyBadge) {
      el.incSaveAllBtn.disabled = dirtyCount === 0;
      if (dirtyCount > 0) {
        el.incDirtyBadge.textContent = String(dirtyCount);
        el.incDirtyBadge.classList.remove('hidden');
      } else {
        el.incDirtyBadge.classList.add('hidden');
      }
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

  function stripPojDiacritics(str) {
    return (str || '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[\u207F\u1D3A]/g, 'n')
      .toLowerCase();
  }

  function hasDiacriticsOrSupN(str) {
    return /[\u0300-\u036f\u207F\u1D3A]/.test((str || '').normalize('NFD'));
  }

  function matchesSearchText(text, rawQuery, foldDiacritics) {
    if (!rawQuery) return true;
    if (foldDiacritics) {
      return stripPojDiacritics(text).includes(stripPojDiacritics(rawQuery));
    }
    return (text || '').toLowerCase().replace(/\u1D3A/g, '\u207F')
      .includes(rawQuery.toLowerCase().replace(/\u1D3A/g, '\u207F'));
  }

  function appendHighlightedText(container, text, rawQuery) {
    if (!rawQuery) {
      container.appendChild(document.createTextNode(text));
      return;
    }
    const re = new RegExp(escapeRegExp(rawQuery), 'gi');
    let lastIdx = 0;
    let m;
    while ((m = re.exec(text)) !== null) {
      if (m[0].length === 0) {
        re.lastIndex++;
        continue;
      }
      if (m.index > lastIdx) {
        container.appendChild(document.createTextNode(text.slice(lastIdx, m.index)));
      }
      const mark = document.createElement('mark');
      mark.textContent = m[0];
      container.appendChild(mark);
      lastIdx = m.index + m[0].length;
    }
    if (lastIdx < text.length) {
      container.appendChild(document.createTextNode(text.slice(lastIdx)));
    }
  }

  function buildGlobalReplaceRegex(rawQuery) {
    if (!rawQuery) return null;
    // Treat superscript ⁿ and ᴺ as equivalent in matching
    const pattern = escapeRegExp(rawQuery).replace(/[\u207F\u1D3A]/g, '[\u207F\u1D3A]');
    return new RegExp(pattern, 'gi');
  }

  function getGlobalReplaceTargets(rawQuery) {
    const re = buildGlobalReplaceRegex(rawQuery);
    if (!re) return { targets: [], fileCount: 0, occurrenceCount: 0 };
    const translatedOnly = el.globalReplaceTranslatedOnly ? el.globalReplaceTranslatedOnly.checked : true;
    const targets = [];
    const fileSet = new Set();
    let occurrenceCount = 0;

    for (let fi = 0; fi < state.files.length; fi++) {
      const f = state.files[fi];
      for (let ei = 0; ei < f.entries.length; ei++) {
        const e = f.entries[ei];
        if (translatedOnly && !isEntryTranslated(e)) continue;
        let entryHits = 0;
        for (const tr of e.translations) {
          re.lastIndex = 0;
          const m = (tr || '').match(re);
          if (m) entryHits += m.length;
        }
        if (entryHits > 0) {
          targets.push({ fi, ei, file: f, entry: e });
          fileSet.add(fi);
          occurrenceCount += entryHits;
        }
      }
    }
    return { targets, fileCount: fileSet.size, occurrenceCount };
  }

  function updateGlobalReplaceBar() {
    if (!el.globalReplaceBar) return;
    const rawQuery = state.globalSearchQuery.trim();
    if (!rawQuery) {
      el.globalReplaceBar.classList.add('hidden');
      return;
    }
    el.globalReplaceBar.classList.remove('hidden');
    const { targets, occurrenceCount } = getGlobalReplaceTargets(rawQuery);
    if (el.globalReplaceCount) {
      el.globalReplaceCount.textContent = String(occurrenceCount);
    }
    if (el.globalReplaceAllBtn) {
      el.globalReplaceAllBtn.disabled = targets.length === 0;
    }

    const curEntry = state.files[state.selectedFileIndex]?.entries[state.selectedEntryIndex];
    const re = buildGlobalReplaceRegex(rawQuery);
    const curHasMatch =
      Boolean(curEntry && re) &&
      curEntry.translations.some((tr) => {
        re.lastIndex = 0;
        return re.test(tr || '');
      });
    if (el.globalReplaceOneBtn) {
      el.globalReplaceOneBtn.disabled = !curHasMatch;
    }
  }

  function replaceInEntryTranslations(fi, ei, rawQuery, replaceStr, preserveCase) {
    const fileRec = state.files[fi];
    const entry = fileRec?.entries[ei];
    if (!fileRec || !entry) return 0;
    const re = buildGlobalReplaceRegex(rawQuery);
    if (!re) return 0;

    let replaced = 0;
    const nextTranslations = entry.translations.map((tr) => {
      re.lastIndex = 0;
      return (tr || '').replace(re, (matched) => {
        replaced++;
        return preserveCase ? applyPojCase(replaceStr, matched) : replaceStr;
      });
    });

    if (replaced === 0) return 0;
    entry.translations = nextTranslations;
    entry.edited = entry.translations.some((v, idx) => v !== (entry.originalTranslations[idx] ?? ''));
    fileRec.dirty = fileRec.entries.some((e) => e.edited);
    scheduleAutoSave(fileRec);
    return replaced;
  }

  function replaceInCurrentGlobalMatch() {
    const rawQuery = state.globalSearchQuery.trim();
    if (!rawQuery) return;
    const replaceStr = el.globalReplaceInput.value;
    const preserveCase = el.globalReplaceMatchCase ? el.globalReplaceMatchCase.checked : true;
    const fi = state.selectedFileIndex;
    const ei = state.selectedEntryIndex;

    const count = replaceInEntryTranslations(fi, ei, rawQuery, replaceStr, preserveCase);
    if (count === 0) {
      showToast(`No occurrences of "${rawQuery}" in current translation.`, 'warn', 2000);
      return;
    }
    updateGlobalStats();
    renderFileList();
    renderActiveEditor(false);
    renderEntriesList();
    refreshInconsistencyBadge();
    showToast(`Replaced ${count} occurrence(s) in current entry.`, 'success', 1600);
  }

  function replaceAllGlobalMatches() {
    const rawQuery = state.globalSearchQuery.trim();
    if (!rawQuery) return;
    const replaceStr = el.globalReplaceInput.value;
    const preserveCase = el.globalReplaceMatchCase ? el.globalReplaceMatchCase.checked : true;
    const { targets, fileCount, occurrenceCount } = getGlobalReplaceTargets(rawQuery);

    if (targets.length === 0) {
      showToast(`No replaceable translation matches for "${rawQuery}".`, 'warn', 2200);
      return;
    }

    if (targets.length > 1) {
      const ok = window.confirm(
        `Replace ${occurrenceCount} occurrence(s) of "${rawQuery}" with "${replaceStr}" across ${targets.length} entries in ${fileCount} XML file(s)?`
      );
      if (!ok) return;
    }

    let totalReplaced = 0;
    const touchedFiles = new Set();
    for (const t of targets) {
      const n = replaceInEntryTranslations(t.fi, t.ei, rawQuery, replaceStr, preserveCase);
      if (n > 0) {
        totalReplaced += n;
        touchedFiles.add(t.fi);
      }
    }

    updateGlobalStats();
    renderFileList();
    renderActiveEditor(false);
    renderEntriesList();
    refreshInconsistencyBadge();
    showToast(
      `Replaced ${totalReplaced} occurrence(s) across ${touchedFiles.size} XML file(s).`,
      'success',
      2400
    );
  }

  function renderEntriesList() {
    const globalRaw = state.globalSearchQuery.trim();
    const frag = document.createDocumentFragment();
    updateGlobalReplaceBar();

    if (globalRaw) {
      // Global Search across ALL XML files (source and/or translation)
      const matches = [];
      let totalMatches = 0;
      const MAX_RESULTS = 500;
      const fold = !hasDiacriticsOrSupN(globalRaw);
      const scope = state.globalSearchScope || 'both';

      for (let fi = 0; fi < state.files.length; fi++) {
        const f = state.files[fi];
        for (let ei = 0; ei < f.entries.length; ei++) {
          const e = f.entries[ei];
          const trText = e.translations.join('\n');
          const srcHit = scope !== 'translation' && matchesSearchText(e.source, globalRaw, fold);
          const trHit = scope !== 'source' && matchesSearchText(trText, globalRaw, fold);
          if (srcHit || trHit) {
            totalMatches++;
            if (matches.length < MAX_RESULTS) {
              matches.push({ fi, ei, file: f, entry: e });
            }
          }
        }
      }

      const scopeLabel =
        scope === 'source' ? ' (Source)' : scope === 'translation' ? ' (Translation)' : '';
      el.entriesListTitle.textContent = `Global Search Results${scopeLabel}`;
      el.entriesCountBadge.textContent =
        totalMatches > MAX_RESULTS ? `${MAX_RESULTS} / ${totalMatches}` : String(totalMatches);

      for (const m of matches) {
        frag.appendChild(createEntryRow(m.fi, m.ei, m.entry, m.file.name, globalRaw));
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
      frag.appendChild(createEntryRow(state.selectedFileIndex, ei, entry, null, ''));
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

  function createEntryRow(fi, ei, entry, showFileName, highlightQuery = '') {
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
      srcCell.appendChild(document.createTextNode('\n'));
    }
    appendHighlightedText(srcCell, entry.source, highlightQuery);

    const trCell = document.createElement('div');
    const primaryTr = entry.translations[0] ?? '';
    trCell.className = 'col-trans' + (primaryTr.trim() === '' ? ' is-empty' : '');
    if (primaryTr.trim() === '') {
      trCell.textContent = '(empty)';
    } else {
      appendHighlightedText(trCell, primaryTr, highlightQuery);
    }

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
          attachPojIme(ta);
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
    updateGlobalReplaceBar();

    // Highlight active row and scroll it into view
    el.entriesList.querySelectorAll('.entry-row.active').forEach((r) => r.classList.remove('active'));
    const activeRow = el.entriesList.querySelector(
      `.entry-row[data-file-index="${state.selectedFileIndex}"][data-entry-index="${state.selectedEntryIndex}"]`
    );
    if (activeRow) {
      activeRow.classList.add('active');
      activeRow.scrollIntoView({ block: 'nearest' });
    }

    hideAiSuggestion(false);

    if (focusTranslation) {
      el.translationTextarea.focus();
      const len = el.translationTextarea.value.length;
      el.translationTextarea.setSelectionRange(len, len);
      if (aiAssistant.enabled) {
        requestAiSuggestion(false);
      }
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

  // ---------- Built-in POJ IME (taigi_viet_telex) ----------

  const SHIFT_TAP_MAX_MS = 800;
  const pojImeEngine =
    typeof window.TaigiVietTelexEngine === 'function' && window.TAIGI_VIET_TELEX_POJ_RULES
      ? new window.TaigiVietTelexEngine(window.TAIGI_VIET_TELEX_POJ_RULES)
      : null;

  const pojIme = {
    enabled: false,
    mode: 'POJ', // 'POJ' | 'EN'
    isApplyingRule: false,
    lastIdentifiedKeydownAt: 0,
    lastPreventedKey: null,
    lastPreventedAt: 0,
    shiftTapArmed: false,
    shiftDownAt: 0,
  };

  function isTouchPrimaryDevice() {
    if (!window.matchMedia) return false;
    return (
      window.matchMedia('(pointer: coarse)').matches &&
      !window.matchMedia('(hover: hover) and (pointer: fine)').matches
    );
  }

  function updatePojImeUI() {
    if (!el.pojImeToggle) return;
    el.pojImeToggle.checked = pojIme.enabled;
    if (el.incPojImeToggle) {
      el.incPojImeToggle.checked = pojIme.enabled;
    }
    if (pojIme.enabled) {
      el.pojImeModeBadge.textContent = pojIme.mode;
      el.pojImeModeBadge.classList.toggle('mode-en', pojIme.mode === 'EN');
      el.pojImeModeBadge.classList.remove('hidden');
      el.pojImeHint.classList.remove('hidden');
    } else {
      el.pojImeModeBadge.classList.add('hidden');
      el.pojImeHint.classList.add('hidden');
    }
  }

  function setPojImeEnabled(enabled) {
    pojIme.enabled = Boolean(enabled) && Boolean(pojImeEngine);
    if (pojIme.enabled) {
      pojIme.mode = 'POJ';
    }
    pojIme.shiftTapArmed = false;
    updatePojImeUI();
  }

  function togglePojImeMode() {
    pojIme.mode = pojIme.mode === 'POJ' ? 'EN' : 'POJ';
    updatePojImeUI();
    showToast(
      pojIme.mode === 'POJ' ? 'POJ IME: POJ (Pe̍h-ōe-jī)' : 'POJ IME: EN (English)',
      'success',
      1000
    );
  }

  function replaceBeforeCaret(textarea, replaceLen, replacement) {
    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const from = Math.max(0, start - replaceLen);

    pojIme.isApplyingRule = true;
    try {
      textarea.setSelectionRange(from, end);
      let inserted = false;
      try {
        inserted = document.execCommand('insertText', false, replacement);
      } catch (_) {
        inserted = false;
      }
      if (!inserted) {
        textarea.setRangeText(replacement, from, end, 'end');
        textarea.dispatchEvent(new Event('input', { bubbles: true }));
      }
    } finally {
      pojIme.isApplyingRule = false;
    }
  }

  function tryApplyPojImeKey(textarea, key, event) {
    if (!pojImeEngine) return false;
    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;

    if ((key === 'BKSP' || key === 'SHIFT_BKSP') && start !== end) {
      return false;
    }

    const before = textarea.value.slice(0, start);
    const res = pojImeEngine.match(before, key);
    if (!res.matched) {
      return false;
    }

    event.preventDefault();
    replaceBeforeCaret(textarea, res.replaceLen, res.output);
    return true;
  }

  function attachPojIme(textarea) {
    if (!textarea || textarea.dataset.pojImeBound === '1') return;
    textarea.dataset.pojImeBound = '1';

    textarea.addEventListener('keydown', (e) => {
      if (!pojIme.enabled) return;

      // Shift-tap detection (physical keyboard only)
      if (e.key === 'Shift') {
        if (
          !isTouchPrimaryDevice() &&
          !e.repeat &&
          !e.ctrlKey &&
          !e.altKey &&
          !e.metaKey &&
          !e.isComposing
        ) {
          pojIme.shiftTapArmed = true;
          pojIme.shiftDownAt = Date.now();
        } else {
          pojIme.shiftTapArmed = false;
        }
        return;
      }

      pojIme.shiftTapArmed = false;

      if (e.key !== 'Unidentified' && e.key !== 'Process') {
        pojIme.lastIdentifiedKeydownAt = performance.now();
      }

      if (pojIme.mode !== 'POJ') return;
      if (e.isComposing || e.key === 'Process') return;
      if (e.ctrlKey || e.altKey || e.metaKey) return;

      if (e.key === 'Backspace') {
        tryApplyPojImeKey(textarea, e.shiftKey ? 'SHIFT_BKSP' : 'BKSP', e);
        return;
      }

      if (e.key.length === 1) {
        if (tryApplyPojImeKey(textarea, e.key, e)) {
          pojIme.lastPreventedKey = e.key;
          pojIme.lastPreventedAt = performance.now();
        } else {
          pojIme.lastPreventedKey = null;
        }
      }
    });

    textarea.addEventListener('keyup', (e) => {
      if (!pojIme.enabled) return;
      if (e.key === 'Shift' && pojIme.shiftTapArmed) {
        pojIme.shiftTapArmed = false;
        if (!isTouchPrimaryDevice() && Date.now() - pojIme.shiftDownAt <= SHIFT_TAP_MAX_MS) {
          togglePojImeMode();
        }
      }
    });

    textarea.addEventListener('blur', () => {
      pojIme.shiftTapArmed = false;
    });

    textarea.addEventListener('beforeinput', (e) => {
      if (!pojIme.enabled || pojIme.isApplyingRule || pojIme.mode !== 'POJ' || e.isComposing) {
        return;
      }
      if (e.inputType === 'insertText' && typeof e.data === 'string' && e.data.length === 1) {
        const now = performance.now();
        if (pojIme.lastPreventedKey === e.data && now - pojIme.lastPreventedAt < 80) {
          pojIme.lastPreventedKey = null;
          e.preventDefault();
          return;
        }
        if (now - pojIme.lastIdentifiedKeydownAt < 80) {
          return;
        }
        tryApplyPojImeKey(textarea, e.data, e);
      }
    });
  }

  function initPojIme() {
    if (!el.pojImeToggle) return;
    if (!pojImeEngine) {
      el.pojImeToggle.disabled = true;
      return;
    }

    setPojImeEnabled(false);

    el.pojImeToggle.addEventListener('change', (e) => {
      setPojImeEnabled(e.target.checked);
      el.translationTextarea.focus();
    });

    attachPojIme(el.translationTextarea);

    const cancelShiftTap = () => {
      pojIme.shiftTapArmed = false;
    };
    window.addEventListener('blur', cancelShiftTap);
    window.addEventListener('mousedown', cancelShiftTap);
  }

  // ---------- Taiwanese Assistant (AI) ----------

  const aiAssistant = {
    enabled: false, // OFF by default to prevent token consumption
    cache: new Map(),
    dismissedKeys: new Set(),
    currentKey: null,
    inFlightKey: null,
    currentSuggestion: null,
    abortController: null,
  };

  function getActiveEntryKey() {
    const fileRec = state.files[state.selectedFileIndex];
    const entry = fileRec?.entries[state.selectedEntryIndex];
    if (!fileRec || !entry) return null;
    return `${fileRec.contextName}\0${entry.source}`;
  }

  function hideAiSuggestion(markDismissed = false) {
    if (aiAssistant.abortController) {
      aiAssistant.abortController.abort();
      aiAssistant.abortController = null;
    }
    aiAssistant.inFlightKey = null;
    if (markDismissed && aiAssistant.currentKey) {
      aiAssistant.dismissedKeys.add(aiAssistant.currentKey);
    }
    aiAssistant.currentSuggestion = null;
    if (el.aiSuggestionBox) {
      el.aiSuggestionBox.classList.add('hidden');
    }
  }

  function showAiSuggestionState(text, mode = 'ready') {
    if (!el.aiSuggestionBox || !el.aiSuggestionText) return;
    el.aiSuggestionBox.classList.remove('hidden');
    el.aiSuggestionText.textContent = text;
    el.aiSuggestionText.classList.toggle('is-loading', mode === 'loading');
    el.aiSuggestionText.classList.toggle('is-error', mode === 'error');
    if (el.aiAcceptBtn) {
      el.aiAcceptBtn.disabled = mode !== 'ready';
    }
  }

  async function requestAiSuggestion(forceRegen = false) {
    if (!aiAssistant.enabled) return;
    const fileRec = state.files[state.selectedFileIndex];
    const entry = fileRec?.entries[state.selectedEntryIndex];
    if (!fileRec || !entry || !entry.source.trim()) return;

    const key = getActiveEntryKey();
    if (!forceRegen && aiAssistant.dismissedKeys.has(key)) return;

    // Avoid aborting and duplicating an identical in-flight request
    if (!forceRegen && aiAssistant.abortController && aiAssistant.inFlightKey === key) {
      return;
    }

    aiAssistant.currentKey = key;

    if (!forceRegen && aiAssistant.cache.has(key)) {
      const cached = aiAssistant.cache.get(key);
      aiAssistant.currentSuggestion = cached;
      showAiSuggestionState(cached, 'ready');
      return;
    }

    if (aiAssistant.abortController) {
      aiAssistant.abortController.abort();
    }
    const controller = new AbortController();
    aiAssistant.abortController = controller;
    aiAssistant.inFlightKey = key;
    aiAssistant.currentSuggestion = null;
    showAiSuggestionState('Generating POJ suggestion...', 'loading');

    const commentParts = [entry.comment, entry.extracomment, entry.translatorcomment].filter(Boolean);

    try {
      const res = await fetch('/api/ai-suggest', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          context: fileRec.contextName,
          source: entry.source,
          currentTranslation: entry.translations[0] ?? '',
          comment: commentParts.join(' | '),
        }),
        signal: controller.signal,
      });

      const data = await res.json().catch(() => ({}));
      if (controller.signal.aborted || getActiveEntryKey() !== key || !aiAssistant.enabled) {
        return;
      }

      if (!res.ok || !data.suggestion) {
        showAiSuggestionState(data.error || `Request failed (HTTP ${res.status})`, 'error');
        return;
      }

      aiAssistant.cache.set(key, data.suggestion);
      aiAssistant.dismissedKeys.delete(key);
      aiAssistant.currentSuggestion = data.suggestion;
      showAiSuggestionState(data.suggestion, 'ready');
    } catch (err) {
      if (controller.signal.aborted || (err && err.name === 'AbortError')) return;
      if (getActiveEntryKey() !== key || !aiAssistant.enabled) return;
      showAiSuggestionState(err.message || 'Failed to reach Taiwanese Assistant', 'error');
    } finally {
      if (aiAssistant.abortController === controller) {
        aiAssistant.abortController = null;
        aiAssistant.inFlightKey = null;
      }
    }
  }

  function acceptAiSuggestion() {
    if (!aiAssistant.currentSuggestion) return;
    const text = aiAssistant.currentSuggestion;
    el.translationTextarea.value = text;
    handleTranslationInput(0, text);
    hideAiSuggestion(false);
    el.translationTextarea.focus();
    const len = el.translationTextarea.value.length;
    el.translationTextarea.setSelectionRange(len, len);
  }

  function initAiAssistant() {
    if (!el.aiAssistantToggle) return;

    aiAssistant.enabled = false;
    el.aiAssistantToggle.checked = false;
    hideAiSuggestion(false);

    el.aiAssistantToggle.addEventListener('change', (e) => {
      aiAssistant.enabled = e.target.checked;
      if (!aiAssistant.enabled) {
        hideAiSuggestion(false);
      } else {
        aiAssistant.dismissedKeys.clear();
        el.translationTextarea.focus();
        requestAiSuggestion(false);
      }
    });

    el.translationTextarea.addEventListener('focus', () => {
      if (aiAssistant.enabled) {
        requestAiSuggestion(false);
      }
    });

    el.translationTextarea.addEventListener('keydown', (e) => {
      if (!aiAssistant.enabled || el.aiSuggestionBox.classList.contains('hidden')) return;
      if (e.key === 'Tab' && aiAssistant.currentSuggestion) {
        e.preventDefault();
        acceptAiSuggestion();
        return;
      }
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        hideAiSuggestion(true);
      }
    });

    if (el.aiAcceptBtn) {
      el.aiAcceptBtn.addEventListener('click', acceptAiSuggestion);
    }
    if (el.aiRegenBtn) {
      el.aiRegenBtn.addEventListener('click', () => {
        if (aiAssistant.enabled) {
          requestAiSuggestion(true);
        }
      });
    }
    if (el.aiDismissBtn) {
      el.aiDismissBtn.addEventListener('click', () => hideAiSuggestion(true));
    }
  }

  // ---------- Inconsistency Check & Batch Editor ----------

  const GLOSSARY_STORAGE_KEY = 'kobo-poj-glossary-rules-v1';

  const DEFAULT_GLOSSARY_RULES = [
    { id: 'bookmark', term: 'bookmark', pattern: '\\bbookmarks?\\b', expected: ['chheh seh á'] },
    { id: 'highlight', term: 'highlight', pattern: '\\bhighlights?\\b', expected: ['ōe sòaⁿ'] },
    { id: 'markup', term: 'markup', pattern: '\\bmarkups?\\b', expected: ['chhiú siá'] },
    { id: 'annotation', term: 'annotation', pattern: '\\bannotations?\\b', expected: ['chù kái'] },
    { id: 'download', term: 'download', pattern: '\\bdownloads?\\b|\\bdownloading\\b|\\bdownloaded\\b', expected: ['lia̍h', 'táuⁿ ló͘'] },
    { id: 'save', term: 'save', pattern: '\\bsaves?\\b|\\bsaved\\b', expected: ['tú chûn'] },
    { id: 'preview', term: 'preview', pattern: '\\bpreviews?\\b', expected: ['chhì tha̍k'] },
    { id: 'demo', term: 'demo', pattern: '\\bdemo\\b', expected: ['kiàn pún'] },
    { id: 'remove', term: 'remove', pattern: '\\bremoves?\\b|\\bremoved\\b|\\bremoving\\b', expected: ['hiat ka̍k'] },
    { id: 'delete', term: 'delete', pattern: '\\bdeletes?\\b|\\bdeleted\\b|\\bdeleting\\b', expected: ['thâi', 'hiat ka̍k'] },
  ];

  const incState = {
    open: false,
    tab: 'same-source', // 'same-source' | 'glossary' | 'issues'
    scope: 'all',       // 'all' | 'upto'
    ignoreCase: true,
    filterText: '',
    termQuery: '',
    activeRuleId: null,
    rules: [],
    lastVisibleItems: [], // [{ fi, ei, textarea }] for batch replace
  };

  function escapeRegExp(str) {
    return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }

  function normPojForCompare(str) {
    return (str || '').trim().toLowerCase().replace(/\u1D3A/g, '\u207F');
  }

  function isEntryTranslated(entry) {
    const primary = entry.translations[0] ?? '';
    return primary.trim() !== '' && primary !== entry.source;
  }

  function loadGlossaryRules() {
    let custom = [];
    try {
      const raw = localStorage.getItem(GLOSSARY_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) custom = parsed;
      }
    } catch (_) {
      custom = [];
    }
    incState.rules = [
      ...DEFAULT_GLOSSARY_RULES.map((r) => ({ ...r, builtin: true })),
      ...custom.map((r) => ({ ...r, builtin: false })),
    ];
  }

  function saveCustomGlossaryRules() {
    try {
      const custom = incState.rules
        .filter((r) => !r.builtin)
        .map(({ id, term, pattern, expected }) => ({ id, term, pattern, expected }));
      localStorage.setItem(GLOSSARY_STORAGE_KEY, JSON.stringify(custom));
    } catch (_) {
      // ignore storage errors
    }
  }

  function applyPojCase(template, referenceText) {
    if (!template || !referenceText) return template;
    const letters = referenceText.match(/\p{L}/gu);
    if (!letters || letters.length === 0) return template;
    const isAllUpper =
      letters.length >= 2 &&
      referenceText === referenceText.toUpperCase() &&
      referenceText !== referenceText.toLowerCase();
    const isAllLower = referenceText === referenceText.toLowerCase() && referenceText !== referenceText.toUpperCase();
    const firstLetter = letters[0];
    const isCapitalized = firstLetter === firstLetter.toUpperCase() && firstLetter !== firstLetter.toLowerCase();

    if (isAllUpper) {
      return template.toUpperCase().replace(/\u207F/g, '\u1D3A');
    }
    if (isAllLower) {
      return template.toLowerCase().replace(/\u1D3A/g, '\u207F');
    }
    if (isCapitalized) {
      const lowerBase = template.replace(/\u1D3A/g, '\u207F');
      return lowerBase.replace(/^(\s*)(\p{L})/u, (_, ws, ch) => ws + ch.toUpperCase());
    }
    return template;
  }

  function getScopedTranslatedItems() {
    const maxFi =
      incState.scope === 'upto' && state.selectedFileIndex >= 0
        ? state.selectedFileIndex
        : state.files.length - 1;
    const items = [];
    for (let fi = 0; fi <= maxFi && fi < state.files.length; fi++) {
      const file = state.files[fi];
      for (let ei = 0; ei < file.entries.length; ei++) {
        const entry = file.entries[ei];
        if (isEntryTranslated(entry)) {
          items.push({ fi, ei, file, entry });
        }
      }
    }
    return items;
  }

  function computeSameSourceGroups(items) {
    const groupsMap = new Map();
    for (const item of items) {
      const normSrc = item.entry.source.trim().replace(/\s+/g, ' ');
      const key = incState.ignoreCase ? normSrc.toLowerCase() : normSrc;
      if (!groupsMap.has(key)) {
        groupsMap.set(key, []);
      }
      groupsMap.get(key).push(item);
    }

    const groups = [];
    for (const [key, list] of groupsMap.entries()) {
      if (list.length < 2) continue;
      const variantCounts = new Map();
      const variantDisplay = new Map();
      for (const item of list) {
        const rawTr = (item.entry.translations[0] ?? '').trim();
        const normTr = incState.ignoreCase ? normPojForCompare(rawTr) : rawTr;
        variantCounts.set(normTr, (variantCounts.get(normTr) || 0) + 1);
        if (!variantDisplay.has(normTr)) {
          variantDisplay.set(normTr, rawTr);
        }
      }
      if (variantCounts.size > 1) {
        const variants = Array.from(variantCounts.entries())
          .sort((a, b) => b[1] - a[1])
          .map(([normTr, count]) => ({ text: variantDisplay.get(normTr), count }));
        groups.push({
          key,
          sourceDisplay: list[0].entry.source,
          items: list,
          variants,
        });
      }
    }
    groups.sort((a, b) => a.sourceDisplay.localeCompare(b.sourceDisplay, undefined, { sensitivity: 'base' }));
    return groups;
  }

  function evaluateGlossaryRule(rule, items) {
    let re;
    try {
      re = new RegExp(rule.pattern, 'i');
    } catch (_) {
      re = new RegExp(escapeRegExp(rule.term), 'i');
    }
    const matches = [];
    const violations = [];
    const expectedNorms = rule.expected.map((x) => normPojForCompare(x)).filter(Boolean);

    for (const item of items) {
      if (!re.test(item.entry.source)) continue;
      const trNorm = normPojForCompare(item.entry.translations[0] ?? '');
      const ok = expectedNorms.length === 0 || expectedNorms.some((exp) => trNorm.includes(exp));
      const rec = { ...item, isViolation: !ok };
      matches.push(rec);
      if (!ok) violations.push(rec);
    }
    return { rule, regex: re, matches, violations };
  }

  function detectEntryIssues(entry) {
    const issues = [];
    const src = entry.source || '';
    const tr = entry.translations[0] ?? '';
    if (!tr.trim() || tr === src) return issues;

    // 1. Placeholder mismatch (%0-%9, %n)
    const srcPh = (src.match(/%[0-9n]/g) || []).sort();
    const trPh = (tr.match(/%[0-9n]/g) || []).sort();
    if (srcPh.join(',') !== trPh.join(',')) {
      issues.push({
        type: 'error',
        label: `Placeholder mismatch (${srcPh.join(' ') || 'none'} → ${trPh.join(' ') || 'none'})`,
      });
    }

    // 2. Broken/unclosed HTML tag (e.g. "<br" at end)
    if (/<[a-zA-Z][^>]*$/.test(tr)) {
      issues.push({ type: 'error', label: 'Unclosed HTML tag' });
    } else {
      const srcTags = (src.match(/<\/?[a-zA-Z]+[^>]*>/g) || []).length;
      const trTags = (tr.match(/<\/?[a-zA-Z]+[^>]*>/g) || []).length;
      if (srcTags > 0 && srcTags !== trTags) {
        issues.push({ type: 'warn', label: `HTML tag count (${srcTags} → ${trTags})` });
      }
    }

    // 3. Non-Latin lookalike characters (Greek / Cyrillic)
    if (/[\u0370-\u03FF\u0400-\u04FF]/.test(tr)) {
      issues.push({ type: 'error', label: 'Non-Latin lookalike char (Greek/Cyrillic)' });
    }

    // 4. Likely Tâi-lô spelling in POJ (e.g. ts-, -nn not present in source)
    const srcLower = src.toLowerCase();
    const tailoMatches = tr.match(/\b(?:ts[aeiouáàâāéèêēíìîīóòôōúùûū]|[a-zA-Z]+nn)\b/gi) || [];
    const badTailo = tailoMatches.filter((w) => !srcLower.includes(w.toLowerCase()));
    if (badTailo.length > 0) {
      issues.push({ type: 'warn', label: `Possible Tâi-lô: ${badTailo.join(', ')}` });
    }

    // 5. Unresolved slash candidate (" / ") not in source
    if (tr.includes(' / ') && !src.includes('/')) {
      issues.push({ type: 'warn', label: 'Unresolved " / " choice' });
    }

    return issues;
  }

  function computeIssueItems(items) {
    const out = [];
    for (const item of items) {
      const issues = detectEntryIssues(item.entry);
      if (issues.length > 0) {
        out.push({ ...item, issues });
      }
    }
    return out;
  }

  function updateEntryFromBatch(fi, ei, newValue) {
    const fileRec = state.files[fi];
    const entry = fileRec?.entries[ei];
    if (!fileRec || !entry) return;

    entry.translations[0] = newValue;
    entry.edited = entry.translations.some((v, idx) => v !== (entry.originalTranslations[idx] ?? ''));
    fileRec.dirty = fileRec.entries.some((e) => e.edited);

    if (fi === state.selectedFileIndex && ei === state.selectedEntryIndex) {
      el.translationTextarea.value = newValue;
      el.charCount.textContent = `${newValue.length} chars`;
    }
    if (fi === state.selectedFileIndex) {
      updateRowInPlace(fi, ei);
    }
    updateGlobalStats();
    renderFileList();
    scheduleAutoSave(fileRec);
  }

  function refreshInconsistencyBadge() {
    if (!el.inconsistencyBadge || state.files.length === 0) return;
    const items = getScopedTranslatedItems();
    const sameGroups = computeSameSourceGroups(items);
    const issueItems = computeIssueItems(items);
    let glossaryViolations = 0;
    for (const r of incState.rules) {
      glossaryViolations += evaluateGlossaryRule(r, items).violations.length;
    }

    const total = sameGroups.length + glossaryViolations + issueItems.length;
    if (total > 0) {
      el.inconsistencyBadge.textContent = String(total);
      el.inconsistencyBadge.classList.remove('hidden');
    } else {
      el.inconsistencyBadge.classList.add('hidden');
    }

    if (el.incCountSameSource) el.incCountSameSource.textContent = String(sameGroups.length);
    if (el.incCountGlossary) el.incCountGlossary.textContent = String(glossaryViolations);
    if (el.incCountIssues) el.incCountIssues.textContent = String(issueItems.length);
  }

  function createHighlightedSourceEl(sourceText, highlightRe) {
    const div = document.createElement('div');
    div.className = 'inc-row-source';
    if (!highlightRe) {
      div.textContent = sourceText;
      return div;
    }
    const globalRe = new RegExp(highlightRe.source, 'gi');
    let lastIdx = 0;
    let m;
    while ((m = globalRe.exec(sourceText)) !== null) {
      if (m[0].length === 0) {
        globalRe.lastIndex++;
        continue;
      }
      if (m.index > lastIdx) {
        div.appendChild(document.createTextNode(sourceText.slice(lastIdx, m.index)));
      }
      const mark = document.createElement('mark');
      mark.textContent = m[0];
      div.appendChild(mark);
      lastIdx = m.index + m[0].length;
    }
    if (lastIdx < sourceText.length) {
      div.appendChild(document.createTextNode(sourceText.slice(lastIdx)));
    }
    return div;
  }

  function createBatchEntryRow(item, options = {}) {
    const { highlightRe = null, badges = [], isViolation = false } = options;
    const row = document.createElement('div');
    row.className = 'inc-row' + (isViolation ? ' is-violation' : '');

    // Meta column (file#idx + badges)
    const meta = document.createElement('div');
    meta.className = 'inc-row-meta';

    const linkBtn = document.createElement('button');
    linkBtn.type = 'button';
    linkBtn.className = 'inc-file-link';
    linkBtn.textContent = `${item.file.name} #${item.ei + 1}`;
    linkBtn.title = 'Open in main editor';
    linkBtn.addEventListener('click', () => {
      closeInconsistencyCheck();
      selectFile(item.fi, item.ei, true);
    });
    meta.appendChild(linkBtn);

    if (badges.length > 0) {
      const badgeWrap = document.createElement('div');
      badgeWrap.className = 'inc-issue-badges';
      for (const b of badges) {
        const span = document.createElement('span');
        span.className = 'inc-issue-badge' + (b.type === 'warn' ? ' warn' : '');
        span.textContent = b.label;
        badgeWrap.appendChild(span);
      }
      meta.appendChild(badgeWrap);
    }

    // Source column
    const srcEl = createHighlightedSourceEl(item.entry.source, highlightRe);

    // Inline editable translation textarea
    const ta = document.createElement('textarea');
    ta.className = 'inc-inline-textarea';
    ta.spellcheck = false;
    ta.value = item.entry.translations[0] ?? '';
    const lineEstimate = Math.min(5, Math.max(1, Math.ceil(ta.value.length / 44)));
    ta.rows = lineEstimate;
    ta.addEventListener('input', () => {
      updateEntryFromBatch(item.fi, item.ei, ta.value);
    });
    attachPojIme(ta);

    // Actions column
    const actions = document.createElement('div');
    actions.className = 'inc-row-actions';
    const jumpBtn = document.createElement('button');
    jumpBtn.type = 'button';
    jumpBtn.className = 'btn btn-ghost btn-xs';
    jumpBtn.textContent = 'Jump';
    jumpBtn.title = 'Jump to this string in editor';
    jumpBtn.addEventListener('click', () => {
      closeInconsistencyCheck();
      selectFile(item.fi, item.ei, true);
    });
    actions.appendChild(jumpBtn);

    row.appendChild(meta);
    row.appendChild(srcEl);
    row.appendChild(ta);
    row.appendChild(actions);

    incState.lastVisibleItems.push({ fi: item.fi, ei: item.ei, entry: item.entry, textarea: ta });
    return row;
  }

  function renderGlossaryChips(items) {
    if (!el.incGlossaryChips) return;
    const frag = document.createDocumentFragment();
    for (const rule of incState.rules) {
      const evalRes = evaluateGlossaryRule(rule, items);
      const chip = document.createElement('button');
      chip.type = 'button';
      const isActive = incState.activeRuleId === rule.id;
      chip.className =
        'inc-glossary-chip' +
        (isActive ? ' active' : '') +
        (evalRes.violations.length > 0 ? ' has-issues' : '');
      chip.title = `${rule.term} → ${rule.expected.join(' / ')} (${evalRes.matches.length} matches, ${evalRes.violations.length} mismatches)`;

      const labelSpan = document.createElement('span');
      labelSpan.textContent = `${rule.term} → ${rule.expected.join(' / ')}`;
      chip.appendChild(labelSpan);

      if (evalRes.violations.length > 0) {
        const cnt = document.createElement('span');
        cnt.className = 'inc-chip-count';
        cnt.textContent = String(evalRes.violations.length);
        chip.appendChild(cnt);
      }

      chip.addEventListener('click', (e) => {
        if (e.target.closest('.inc-chip-del')) return;
        if (incState.activeRuleId === rule.id) {
          incState.activeRuleId = null;
          incState.termQuery = '';
          el.incTermQuery.value = '';
          el.incClearTermBtn.classList.add('hidden');
        } else {
          incState.activeRuleId = rule.id;
          incState.termQuery = rule.term;
          el.incTermQuery.value = rule.term;
          el.incClearTermBtn.classList.remove('hidden');
        }
        renderInconsistencyCheck();
      });

      if (!rule.builtin) {
        const del = document.createElement('span');
        del.className = 'inc-chip-del';
        del.textContent = '✕';
        del.title = 'Remove custom rule';
        del.addEventListener('click', (e) => {
          e.stopPropagation();
          incState.rules = incState.rules.filter((r) => r.id !== rule.id);
          if (incState.activeRuleId === rule.id) {
            incState.activeRuleId = null;
            incState.termQuery = '';
            el.incTermQuery.value = '';
          }
          saveCustomGlossaryRules();
          renderInconsistencyCheck();
        });
        chip.appendChild(del);
      }

      frag.appendChild(chip);
    }
    el.incGlossaryChips.innerHTML = '';
    el.incGlossaryChips.appendChild(frag);
  }

  function renderInconsistencyCheck() {
    if (!incState.open) return;

    const items = getScopedTranslatedItems();
    const sameGroups = computeSameSourceGroups(items);
    const issueItems = computeIssueItems(items);
    const ruleResults = incState.rules.map((r) => evaluateGlossaryRule(r, items));
    const totalGlossaryViolations = ruleResults.reduce((acc, r) => acc + r.violations.length, 0);

    el.incCountSameSource.textContent = String(sameGroups.length);
    el.incCountGlossary.textContent = String(totalGlossaryViolations);
    el.incCountIssues.textContent = String(issueItems.length);

    const totalBadge = sameGroups.length + totalGlossaryViolations + issueItems.length;
    if (totalBadge > 0) {
      el.inconsistencyBadge.textContent = String(totalBadge);
      el.inconsistencyBadge.classList.remove('hidden');
    } else {
      el.inconsistencyBadge.classList.add('hidden');
    }

    el.incIgnoreCaseWrap.classList.toggle('hidden', incState.tab !== 'same-source');
    el.incTermToolbar.classList.toggle('hidden', incState.tab !== 'glossary');

    const filterQ = incState.filterText.trim().toLowerCase();
    incState.lastVisibleItems = [];
    el.incResults.innerHTML = '';
    const frag = document.createDocumentFragment();

    if (incState.tab === 'same-source') {
      const filtered = sameGroups.filter((g) => {
        if (!filterQ) return true;
        if (g.sourceDisplay.toLowerCase().includes(filterQ)) return true;
        return g.items.some(
          (i) =>
            i.file.name.toLowerCase().includes(filterQ) ||
            (i.entry.translations[0] ?? '').toLowerCase().includes(filterQ)
        );
      });

      el.incSummaryPill.textContent = `${filtered.length} conflicting group(s)`;

      if (filtered.length === 0) {
        el.incResults.innerHTML =
          '<div class="inc-empty-state"><strong>All clear!</strong>No identical source strings with different translations found in this scope.</div>';
        return;
      }

      for (const group of filtered) {
        const card = document.createElement('div');
        card.className = 'inc-card';

        const header = document.createElement('div');
        header.className = 'inc-card-header';
        const title = document.createElement('div');
        title.className = 'inc-card-title';
        title.textContent = group.sourceDisplay;
        const sub = document.createElement('span');
        sub.className = 'inc-card-sub';
        sub.textContent = `${group.items.length} occurrences · ${group.variants.length} translations`;
        header.appendChild(title);
        header.appendChild(sub);
        card.appendChild(header);

        // Quick unify bar
        const unifyBar = document.createElement('div');
        unifyBar.className = 'inc-unify-bar';
        const unifyLbl = document.createElement('span');
        unifyLbl.className = 'helper-label';
        unifyLbl.textContent = 'Unify all to:';
        unifyBar.appendChild(unifyLbl);

        const groupTextareas = [];
        for (const variant of group.variants) {
          const vBtn = document.createElement('button');
          vBtn.type = 'button';
          vBtn.className = 'inc-variant-btn';
          vBtn.title = 'Apply this translation to all entries in this group (matching each entry’s capitalization)';
          const txtSpan = document.createElement('span');
          txtSpan.textContent = variant.text;
          const cntSpan = document.createElement('span');
          cntSpan.className = 'inc-variant-count';
          cntSpan.textContent = `(${variant.count})`;
          vBtn.appendChild(txtSpan);
          vBtn.appendChild(cntSpan);
          vBtn.addEventListener('click', () => {
            group.items.forEach((it, idx) => {
              const adjusted = incState.ignoreCase
                ? applyPojCase(variant.text, it.entry.source)
                : variant.text;
              updateEntryFromBatch(it.fi, it.ei, adjusted);
              if (groupTextareas[idx]) groupTextareas[idx].value = adjusted;
            });
            showToast(`Unified ${group.items.length} entries`, 'success', 1600);
            refreshInconsistencyBadge();
          });
          unifyBar.appendChild(vBtn);
        }
        card.appendChild(unifyBar);

        const rowsWrap = document.createElement('div');
        rowsWrap.className = 'inc-card-rows';
        for (const item of group.items) {
          const row = createBatchEntryRow(item);
          groupTextareas.push(row.querySelector('.inc-inline-textarea'));
          rowsWrap.appendChild(row);
        }
        card.appendChild(rowsWrap);
        frag.appendChild(card);
      }

      el.incResults.appendChild(frag);
      return;
    }

    if (incState.tab === 'glossary') {
      renderGlossaryChips(items);

      const q = incState.termQuery.trim();
      const activeRule = incState.activeRuleId
        ? incState.rules.find((r) => r.id === incState.activeRuleId)
        : null;

      if (q) {
        // Inspect a specific English term or clicked glossary rule across all entries
        let re;
        let expectedHint = '';
        let matchList = [];
        if (activeRule && activeRule.term.toLowerCase() === q.toLowerCase()) {
          const evalRes = evaluateGlossaryRule(activeRule, items);
          re = evalRes.regex;
          expectedHint = `Expected: ${activeRule.expected.join(' / ')}`;
          // Violations first, then matching ones
          matchList = [
            ...evalRes.matches.filter((m) => m.isViolation),
            ...evalRes.matches.filter((m) => !m.isViolation),
          ];
        } else {
          re = new RegExp(`\\b${escapeRegExp(q)}`, 'i');
          matchList = items
            .filter((it) => re.test(it.entry.source))
            .map((it) => ({ ...it, isViolation: false }));
        }

        if (filterQ) {
          matchList = matchList.filter(
            (m) =>
              m.file.name.toLowerCase().includes(filterQ) ||
              m.entry.source.toLowerCase().includes(filterQ) ||
              (m.entry.translations[0] ?? '').toLowerCase().includes(filterQ)
          );
        }

        const violationCount = matchList.filter((m) => m.isViolation).length;
        el.incSummaryPill.textContent = expectedHint
          ? `${matchList.length} matches · ${violationCount} mismatch(es)`
          : `${matchList.length} matching entries`;

        if (matchList.length === 0) {
          el.incResults.innerHTML = `<div class="inc-empty-state">No translated entries matched "${escapeXmlText(q)}".</div>`;
          return;
        }

        const card = document.createElement('div');
        card.className = 'inc-card';
        const header = document.createElement('div');
        header.className = 'inc-card-header';
        const title = document.createElement('div');
        title.className = 'inc-card-title';
        title.textContent = `Term: "${q}"`;
        const sub = document.createElement('span');
        sub.className = 'inc-card-sub';
        sub.textContent = expectedHint
          ? `${expectedHint} (${violationCount} mismatch / ${matchList.length} total)`
          : `${matchList.length} translated entries`;
        header.appendChild(title);
        header.appendChild(sub);
        card.appendChild(header);

        const rowsWrap = document.createElement('div');
        rowsWrap.className = 'inc-card-rows';
        for (const m of matchList) {
          const badges = m.isViolation
            ? [{ type: 'warn', label: `Expected: ${activeRule.expected.join(' / ')}` }]
            : [];
          rowsWrap.appendChild(
            createBatchEntryRow(m, { highlightRe: re, badges, isViolation: m.isViolation })
          );
        }
        card.appendChild(rowsWrap);
        frag.appendChild(card);
        el.incResults.appendChild(frag);
        return;
      }

      // Overview: show all glossary rules that currently have mismatches
      const violatingRules = ruleResults.filter((r) => r.violations.length > 0);
      el.incSummaryPill.textContent = `${totalGlossaryViolations} glossary mismatch(es)`;

      if (violatingRules.length === 0) {
        el.incResults.innerHTML =
          '<div class="inc-empty-state"><strong>All glossary rules match!</strong>Click any glossary chip above or type an English term to inspect and batch-edit its translations.</div>';
        return;
      }

      for (const res of violatingRules) {
        const rows = filterQ
          ? res.violations.filter(
              (m) =>
                m.file.name.toLowerCase().includes(filterQ) ||
                m.entry.source.toLowerCase().includes(filterQ) ||
                (m.entry.translations[0] ?? '').toLowerCase().includes(filterQ)
            )
          : res.violations;
        if (rows.length === 0) continue;

        const card = document.createElement('div');
        card.className = 'inc-card';
        const header = document.createElement('div');
        header.className = 'inc-card-header';
        const title = document.createElement('div');
        title.className = 'inc-card-title';
        title.textContent = `${res.rule.term} → ${res.rule.expected.join(' / ')}`;
        const sub = document.createElement('span');
        sub.className = 'inc-card-sub';
        sub.textContent = `${rows.length} mismatch(es) out of ${res.matches.length} occurrences`;
        header.appendChild(title);
        header.appendChild(sub);
        card.appendChild(header);

        const rowsWrap = document.createElement('div');
        rowsWrap.className = 'inc-card-rows';
        for (const m of rows) {
          rowsWrap.appendChild(
            createBatchEntryRow(m, {
              highlightRe: res.regex,
              badges: [{ type: 'warn', label: `Expected: ${res.rule.expected.join(' / ')}` }],
              isViolation: true,
            })
          );
        }
        card.appendChild(rowsWrap);
        frag.appendChild(card);
      }
      el.incResults.appendChild(frag);
      return;
    }

    if (incState.tab === 'issues') {
      const filtered = issueItems.filter((it) => {
        if (!filterQ) return true;
        return (
          it.file.name.toLowerCase().includes(filterQ) ||
          it.entry.source.toLowerCase().includes(filterQ) ||
          (it.entry.translations[0] ?? '').toLowerCase().includes(filterQ) ||
          it.issues.some((iss) => iss.label.toLowerCase().includes(filterQ))
        );
      });

      el.incSummaryPill.textContent = `${filtered.length} entry issue(s)`;

      if (filtered.length === 0) {
        el.incResults.innerHTML =
          '<div class="inc-empty-state"><strong>No issues found!</strong>All placeholders, HTML tags, and POJ spellings look clean in this scope.</div>';
        return;
      }

      const card = document.createElement('div');
      card.className = 'inc-card';
      const header = document.createElement('div');
      header.className = 'inc-card-header';
      const title = document.createElement('div');
      title.className = 'inc-card-title';
      title.textContent = 'Placeholders, HTML Tags & POJ Spelling Issues';
      const sub = document.createElement('span');
      sub.className = 'inc-card-sub';
      sub.textContent = `${filtered.length} flagged entries — edit inline to fix`;
      header.appendChild(title);
      header.appendChild(sub);
      card.appendChild(header);

      const rowsWrap = document.createElement('div');
      rowsWrap.className = 'inc-card-rows';
      for (const item of filtered) {
        rowsWrap.appendChild(
          createBatchEntryRow(item, { badges: item.issues, isViolation: true })
        );
      }
      card.appendChild(rowsWrap);
      frag.appendChild(card);
      el.incResults.appendChild(frag);
    }
  }

  function runBatchReplaceInShown() {
    const findStr = el.incFindPoj.value;
    const replaceStr = el.incReplacePoj.value;
    if (!findStr) {
      showToast('Enter text in "Find in POJ" first.', 'warn', 2000);
      el.incFindPoj.focus();
      return;
    }
    const preserveCase = el.incPreserveCase.checked;
    const findRe = new RegExp(escapeRegExp(findStr), 'gi');

    let changedRows = 0;
    for (const row of incState.lastVisibleItems) {
      const cur = row.entry.translations[0] ?? '';
      if (!findRe.test(cur)) continue;
      findRe.lastIndex = 0;
      const next = cur.replace(findRe, (matched) =>
        preserveCase ? applyPojCase(replaceStr, matched) : replaceStr
      );
      if (next !== cur) {
        updateEntryFromBatch(row.fi, row.ei, next);
        if (row.textarea) row.textarea.value = next;
        changedRows++;
      }
    }

    if (changedRows > 0) {
      showToast(`Replaced in ${changedRows} entr${changedRows === 1 ? 'y' : 'ies'}.`, 'success', 2000);
      refreshInconsistencyBadge();
    } else {
      showToast(`No occurrences of "${findStr}" found in shown entries.`, 'warn', 2200);
    }
  }

  function openInconsistencyCheck() {
    if (state.files.length === 0) return;
    incState.open = true;
    el.editorWorkspace.classList.add('hidden');
    el.inconsistencyWorkspace.classList.remove('hidden');
    el.inconsistencyBtn.classList.add('active');
    renderInconsistencyCheck();
  }

  function closeInconsistencyCheck() {
    if (!incState.open) return;
    incState.open = false;
    el.inconsistencyWorkspace.classList.add('hidden');
    if (state.files.length > 0) {
      el.editorWorkspace.classList.remove('hidden');
    }
    el.inconsistencyBtn.classList.remove('active');
    renderActiveEditor(false);
    refreshInconsistencyBadge();
  }

  function initInconsistencyCheck() {
    loadGlossaryRules();
    if (!el.inconsistencyBtn) return;

    el.inconsistencyBtn.addEventListener('click', () => {
      if (incState.open) {
        closeInconsistencyCheck();
      } else {
        openInconsistencyCheck();
      }
    });

    el.incBackBtn.addEventListener('click', closeInconsistencyCheck);
    el.incRescanBtn.addEventListener('click', () => {
      renderInconsistencyCheck();
      showToast('Rescanned translations', 'success', 1200);
    });
    el.incSaveAllBtn.addEventListener('click', saveAllDirty);

    el.incScopeSelect.addEventListener('change', (e) => {
      incState.scope = e.target.value;
      renderInconsistencyCheck();
    });

    if (el.incPojImeToggle) {
      el.incPojImeToggle.addEventListener('change', (e) => {
        setPojImeEnabled(e.target.checked);
      });
    }

    el.incTabs.addEventListener('click', (e) => {
      const btn = e.target.closest('.inc-tab');
      if (!btn) return;
      el.incTabs.querySelectorAll('.inc-tab').forEach((t) => t.classList.remove('active'));
      btn.classList.add('active');
      incState.tab = btn.dataset.tab;
      renderInconsistencyCheck();
    });

    el.incIgnoreCase.addEventListener('change', (e) => {
      incState.ignoreCase = e.target.checked;
      renderInconsistencyCheck();
    });

    let incFilterTimer = null;
    el.incFilterInput.addEventListener('input', (e) => {
      clearTimeout(incFilterTimer);
      incFilterTimer = setTimeout(() => {
        incState.filterText = e.target.value;
        renderInconsistencyCheck();
      }, 140);
    });

    let incTermTimer = null;
    el.incTermQuery.addEventListener('input', (e) => {
      const val = e.target.value;
      el.incClearTermBtn.classList.toggle('hidden', val.trim() === '');
      incState.activeRuleId = null;
      clearTimeout(incTermTimer);
      incTermTimer = setTimeout(() => {
        incState.termQuery = val;
        renderInconsistencyCheck();
      }, 150);
    });

    el.incClearTermBtn.addEventListener('click', () => {
      el.incTermQuery.value = '';
      el.incClearTermBtn.classList.add('hidden');
      incState.termQuery = '';
      incState.activeRuleId = null;
      renderInconsistencyCheck();
    });

    el.incBatchReplaceBtn.addEventListener('click', runBatchReplaceInShown);

    el.incToggleAddRuleBtn.addEventListener('click', () => {
      el.incAddRuleForm.classList.toggle('hidden');
      if (!el.incAddRuleForm.classList.contains('hidden')) {
        el.incNewRuleTerm.focus();
      }
    });

    el.incCancelRuleBtn.addEventListener('click', () => {
      el.incAddRuleForm.classList.add('hidden');
      el.incNewRuleTerm.value = '';
      el.incNewRuleExpected.value = '';
    });

    el.incSaveRuleBtn.addEventListener('click', () => {
      const term = el.incNewRuleTerm.value.trim();
      const expected = el.incNewRuleExpected.value
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      if (!term || expected.length === 0) {
        showToast('Enter both English term and expected POJ.', 'warn', 2000);
        return;
      }
      const id = 'custom_' + Date.now();
      const pattern = `\\b${escapeRegExp(term)}s?\\b`;
      incState.rules.push({ id, term, pattern, expected, builtin: false });
      saveCustomGlossaryRules();
      el.incNewRuleTerm.value = '';
      el.incNewRuleExpected.value = '';
      el.incAddRuleForm.classList.add('hidden');
      incState.activeRuleId = id;
      incState.termQuery = term;
      el.incTermQuery.value = term;
      el.incClearTermBtn.classList.remove('hidden');
      renderInconsistencyCheck();
      showToast(`Added glossary rule: ${term}`, 'success', 1600);
    });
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
      closeInconsistencyCheck();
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
        if (val.trim() && incState.open) {
          closeInconsistencyCheck();
        }
        state.globalSearchQuery = val;
        renderEntriesList();
      }, 150);
    });

    if (el.globalSearchScope) {
      el.globalSearchScope.addEventListener('change', (e) => {
        state.globalSearchScope = e.target.value;
        if (state.globalSearchQuery.trim()) {
          if (incState.open) closeInconsistencyCheck();
          renderEntriesList();
        }
      });
    }

    el.clearGlobalSearch.addEventListener('click', () => {
      el.globalSearch.value = '';
      state.globalSearchQuery = '';
      el.clearGlobalSearch.classList.add('hidden');
      renderEntriesList();
    });

    // Global Replace controls
    if (el.globalReplaceInput) {
      attachPojIme(el.globalReplaceInput);
      el.globalReplaceInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
          e.preventDefault();
          replaceAllGlobalMatches();
        }
      });
    }
    if (el.globalReplaceTranslatedOnly) {
      el.globalReplaceTranslatedOnly.addEventListener('change', updateGlobalReplaceBar);
    }
    if (el.globalReplaceOneBtn) {
      el.globalReplaceOneBtn.addEventListener('click', replaceInCurrentGlobalMatch);
    }
    if (el.globalReplaceAllBtn) {
      el.globalReplaceAllBtn.addEventListener('click', replaceAllGlobalMatches);
    }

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

      // Ctrl+K: Focus global search
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        el.globalSearch.focus();
        el.globalSearch.select();
        return;
      }

      // Ctrl+S / Ctrl+Shift+S
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        if (e.shiftKey || incState.open) {
          saveAllDirty();
        } else {
          saveFile(state.files[state.selectedFileIndex]);
        }
        return;
      }

      if (incState.open) return;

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
  initPojIme();
  initAiAssistant();
  initInconsistencyCheck();
  bindEvents();
})();
