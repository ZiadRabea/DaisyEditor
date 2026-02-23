require.config({ paths: { 'vs': window.__MONACO_BASE__ + 'vs' }});

require(['vs/editor/editor.main'], function() {
  // --- Create editors (unchanged) ---
  window.htmlEditor = monaco.editor.create(document.getElementById('htmlMonaco'), {
    value: document.getElementById('htmlTextarea').value,
    language: 'html',
    theme: 'vs-dark',
    automaticLayout: true,
    minimap: { enabled: false },
    readOnly: false,
    fontSize: 13
  });

  window.cssEditor = monaco.editor.create(document.getElementById('cssMonaco'), {
    value: document.getElementById('cssTextarea').value,
    language: 'css',
    theme: 'vs-dark',
    automaticLayout: true,
    minimap: { enabled: false },
    readOnly: false,
    fontSize: 13
  });

  window.jsEditor = monaco.editor.create(document.getElementById('jsMonaco'), {
    value: document.getElementById('jsTextarea').value,
    language: 'javascript',
    theme: 'vs-dark',
    automaticLayout: true,
    minimap: { enabled: false },
    readOnly: false,
    fontSize: 13
  });

  // small niceties
  document.getElementById('htmlMonaco').addEventListener('click', () => htmlEditor.focus());
  document.getElementById('cssMonaco').addEventListener('click', () => cssEditor.focus());
  document.getElementById('jsMonaco').addEventListener('click', () => jsEditor.focus());

  [htmlEditor, cssEditor, jsEditor].forEach(ed => ed.updateOptions({ readOnly: false, automaticLayout: true }));

  // --- preview update function ---
  function updatePreviewContent() {
    const html = htmlEditor.getValue();
    const css = `<style>${cssEditor.getValue()}</style>`;
    const js  = `<script>${jsEditor.getValue()}<\/script>`;
    const iframe = document.getElementById('preview');
    iframe.srcdoc = `<!doctype html><html><head><meta charset="utf-8">${css}</head><body>${html}${js}</body></html>`;
  }

  // --- storage helpers (must be inside because they reference editors) ---
  function saveToStorage() {
    try {
      localStorage.setItem('editor_html', htmlEditor.getValue());
      localStorage.setItem('editor_css', cssEditor.getValue());
      localStorage.setItem('editor_js', jsEditor.getValue());
    } catch (e) {
      console.warn('Could not save to localStorage', e);
    }
  }

  function loadFromStorage() {
    const html = localStorage.getItem('editor_html');
    const css  = localStorage.getItem('editor_css');
    const js   = localStorage.getItem('editor_js');

    if (html) htmlEditor.setValue(html);
    if (css)  cssEditor.setValue(css);
    if (js)   jsEditor.setValue(js);
  }

  // attach save-on-change listeners
  [htmlEditor, cssEditor, jsEditor].forEach(ed => {
    ed.onDidChangeModelContent(saveToStorage);
    // also update preview live
    ed.onDidChangeModelContent(updatePreviewContent);
  });

  // --- buttons: run, reset, download ---
  document.getElementById('runBtn').addEventListener('click', updatePreviewContent);

  document.getElementById('resetBtn').addEventListener('click', () => {
    htmlEditor.setValue('<!DOCTYPE html>\n<html lang="en">\n\t<head>\n\t\t<meta charset="UTF-8">\n\t\t<meta name="viewport" content="width=device-width, initial-scale=1.0">\n\t\t<title>Document Title</title>\n\t\t<link rel="stylesheet" href="style.css"/>\n\t</head>\n\t<body>\n\t\t<h1> Hello World </h1>\n\t\t<script src="script.js"></script>\n\t</body>\n</html>');
    cssEditor.setValue('body { background-color: #0f1724; color: #e6edf3; }');
    jsEditor.setValue('console.log("Hello from JS!");');
    updatePreviewContent();

    // clear saved state
    localStorage.removeItem('editor_html');
    localStorage.removeItem('editor_css');
    localStorage.removeItem('editor_js');
  });

  // Download zip (needs JSZip and FileSaver available globally)
  const downloadBtn = document.getElementById('downloadBtn');
  if (downloadBtn && typeof JSZip !== 'undefined' && typeof saveAs !== 'undefined') {
    downloadBtn.addEventListener('click', () => {
      const zip = new JSZip();
      zip.file("index.html", htmlEditor.getValue());
      zip.file("style.css", cssEditor.getValue());
      zip.file("script.js", jsEditor.getValue());

      zip.generateAsync({type:"blob"}).then(content => saveAs(content, "my-code.zip"));
    });
  }

  // --- mobile UI / tabs code (unchanged, kept inside) ---
  const mobileNav = document.getElementById('mobileNav');
  const navButtons = Array.from(document.querySelectorAll('#mobileNav .nav-btn'));
  const wrappers = {
    html: document.getElementById('htmlWrapper'),
    css: document.getElementById('cssWrapper'),
    js: document.getElementById('jsWrapper')
  };
  const previewEl = document.getElementById('preview');

  function refreshMobileUIVisibility() {
    const isMobile = window.matchMedia('(max-width: 640px)').matches;
    if (mobileNav) mobileNav.style.display = isMobile ? 'flex' : 'none';

    if (isMobile && !document.querySelector('.mobile-active')) {
      setActivePanel('html');
    }

    if (!isMobile) {
      previewEl.classList.remove('mobile-active');
      Object.values(wrappers).forEach(w => w && (w.style.display = ''));
    } else {
      const active = document.querySelector('.mobile-active');
      if (active && active.__panelEditor) {
        active.__panelEditor.layout();
      }
    }
  }

  function markDesktopTabs() {
    ['html','css','js'].forEach(name => {
      const t = document.getElementById(name + 'Tab');
      if (t) t.classList.remove('active');
    });
  }

  function setActivePanel(panel) {
    document.querySelectorAll('.editor-wrapper.mobile-active').forEach(el => {
      el.classList.remove('mobile-active');
      delete el.__panelEditor;
    });
    previewEl.classList.remove('mobile-active');

    navButtons.forEach(btn => {
      btn.classList.toggle('active', btn.dataset.target === panel);
    });

    markDesktopTabs();
    const desktopTab = document.getElementById(panel + 'Tab');
    if (desktopTab) desktopTab.classList.add('active');

    if (panel === 'preview') {
      updatePreviewContent();
      previewEl.classList.add('mobile-active');
      [htmlEditor, cssEditor, jsEditor].forEach(ed => ed.blur && ed.blur());
    } else {
      const wrapper = wrappers[panel];
      if (!wrapper) return;
      wrapper.classList.add('mobile-active');

      let editorInstance = panel === 'html' ? htmlEditor : panel === 'css' ? cssEditor : jsEditor;
      wrapper.__panelEditor = editorInstance;

      previewEl.classList.remove('mobile-active');

      setTimeout(() => {
        try { editorInstance.layout(); editorInstance.focus(); } catch(e) { /* ignore */ }
      }, 60);
    }
  }

  navButtons.forEach(btn => {
    btn.addEventListener('click', () => setActivePanel(btn.dataset.target));
  });

  ['html','css','js'].forEach(name => {
    const t = document.getElementById(name + 'Tab');
    if (t) t.addEventListener('click', () => setActivePanel(name));
  });

  window.addEventListener('resize', refreshMobileUIVisibility);
  refreshMobileUIVisibility();

  if (window.matchMedia('(max-width: 640px)').matches) {
    setActivePanel('html');
  }

  loadFromStorage();
  updatePreviewContent();
});