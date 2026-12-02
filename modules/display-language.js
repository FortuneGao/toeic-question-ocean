const displayLanguage = (() => {
  const storageKey = "toeicOcean.displayLanguage.v1";
  const simplify = OpenCC.Converter({ from: "twp", to: "cn" });
  const attributes = ["alt", "aria-description", "aria-label", "content", "placeholder", "title"];
  const excluded = 'script, style, textarea, pre, code, [contenteditable], [translate="no"]';
  const containsChinese = /\p{Script=Han}/u;
  const originals = new WeakMap();
  const button = document.querySelector("#displayLanguageToggle");
  let language = "zh-CN";

  function update(node, attribute = "") {
    const owner = attribute ? node : node.parentElement;
    if (!owner || owner.closest(excluded)) return;
    const current = attribute ? node.getAttribute(attribute) : node.data;
    const saved = originals.get(node);
    const previous = saved?.get(attribute);
    const original = previous?.converted === current ? previous.original : current;
    if (original === null || !containsChinese.test(original)) {
      saved?.delete(attribute);
      return;
    }

    const value = language === "zh-CN" ? simplify(original) : original;
    if (value === original) {
      saved?.delete(attribute);
    } else if (value !== current) {
      const entries = saved ?? new Map();
      entries.set(attribute, { original, converted: value });
      originals.set(node, entries);
    }
    if (value === current) return;
    if (attribute) node.setAttribute(attribute, value);
    else node.data = value;
  }

  function updateTree(node) {
    if (!node.isConnected) return;
    if (node.nodeType === Node.TEXT_NODE) {
      update(node);
      return;
    }
    if (node.nodeType !== Node.ELEMENT_NODE || node.closest(excluded)) return;
    for (const attribute of attributes) {
      if (node.hasAttribute(attribute)) update(node, attribute);
    }
    for (const child of node.childNodes) updateTree(child);
  }

  const observer = new MutationObserver(records => {
    for (const record of records) {
      if (!record.target.isConnected) continue;
      if (record.type === "childList") {
        for (const node of record.addedNodes) updateTree(node);
      } else {
        update(record.target, record.attributeName ?? "");
      }
    }
  });

  function setLanguage(next) {
    observer.disconnect();
    language = next;
    document.documentElement.lang = language;
    button.textContent = language === "zh-CN" ? "繁體中文" : "简体中文";
    button.lang = language === "zh-CN" ? "zh-TW" : "zh-CN";
    updateTree(document.documentElement);
    if (language === "zh-CN") {
      observer.observe(document.documentElement, {
        subtree: true,
        childList: true,
        characterData: true,
        attributes: true,
        attributeFilter: attributes
      });
    }
    document.dispatchEvent(new Event("displaylanguagechange"));
  }

  try {
    if (localStorage.getItem(storageKey) === "zh-TW") language = "zh-TW";
  } catch {
    // Language switching remains available when storage is blocked.
  }
  setLanguage(language);
  button.addEventListener("click", () => {
    setLanguage(language === "zh-CN" ? "zh-TW" : "zh-CN");
    try {
      localStorage.setItem(storageKey, language);
    } catch {
      // The current document still uses the selected language.
    }
  });

  return { simplify };
})();
