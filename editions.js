// Set the design before the first paint. Only an explicit choice is saved.
;(() => {
  const root = document.documentElement
  const url = new URL(location.href)
  const ids = ["signal", "press", "cherry", "marine", "store"]
  const key = "gn_edition"
  function saved() {
    try { return localStorage.getItem(key) } catch { return null }
  }
  let selection
  function apply(value) {
    selection = ids.includes(value) ? value : "default"
    root.toggleAttribute("data-main", selection === "default" && value !== "legacy")
    if (root.hasAttribute("data-main")) value = "signal"
    if (ids.includes(value)) root.dataset.edition = value
    else delete root.dataset.edition
  }
  // A shared link previews the whole site in this tab. Only the picker
  // changes the user's saved preference across browser sessions.
  const tabKey = "gn_design_preview"
  const preview = url.searchParams.get("design")
  const legacy = ["pine","cobalt","plum","original"].includes(url.searchParams.get("palette")) || url.searchParams.get("ui") === "chitaj-gorod"
  let design = saved()
  try {
    if (ids.includes(preview) || preview === "default") {
      sessionStorage.setItem(tabKey, preview)
      sessionStorage.removeItem("gn_ui")
      sessionStorage.removeItem("gn_palette")
    } else if (url.searchParams.get("ui") === "default" && !legacy) {
      sessionStorage.setItem(tabKey, "default")
    } else if (legacy) {
      sessionStorage.setItem(tabKey, "legacy")
    }
    design = sessionStorage.getItem(tabKey) || design
  } catch {}
  apply(ids.includes(preview) || preview === "default" ? preview : legacy ? "legacy" : design)

  window.addEventListener("DOMContentLoaded", () => {
    const ky = window.GN_LANG === "ky" || root.lang === "ky"
    const title = ky ? "Сайттын дизайны" : "Дизайн сайта"
    const label = "Дизайн"
    const names = ky
      ? ["Негизги дизайн", "Асимметрия", "Журнал", "Тегерек бурчтар", "Эки тилке", "Витрина"]
      : ["Основной дизайн", "Асимметрия", "Журнал", "Скругления", "Две колонки", "Витрина"]
    const modal = document.createElement("dialog")
    modal.className = "design-dialog"
    modal.setAttribute("aria-labelledby", "design-title")
    modal.innerHTML = `
      <div class="design-top"><h2 id="design-title">${title}</h2>
      <button type="button" class="design-close" aria-label="${ky ? "Жабуу" : "Закрыть"}">×</button></div>
      <p>${ky ? "Тандооңуз ушул браузерде сакталат." : "Выбор сохранится в этом браузере."}</p>
      <div class="design-grid">${["default", ...ids].map((id, i) => `
        <button type="button" data-choice="${id}">
          <span class="design-sample" aria-hidden="true">
            <b>GN</b><span><i></i><em></em></span>
          </span>
          <strong>${names[i]}</strong>
        </button>`).join("")}</div>`
    document.body.append(modal)
    modal.querySelector(".design-close").onclick = () => modal.close()
    modal.addEventListener("click", e => {
      if (e.target === modal) {
        const box = modal.getBoundingClientRect()
        if (e.clientX < box.left || e.clientX > box.right || e.clientY < box.top || e.clientY > box.bottom) modal.close()
      }
      const option = e.target.closest("[data-choice]")
      if (!option) return
      const choice = option.dataset.choice
      const current = new URL(location.href)
      for (const param of ["palette","ui","design"]) current.searchParams.delete(param)
      try {
        sessionStorage.removeItem(tabKey)
        sessionStorage.removeItem("gn_ui")
        sessionStorage.removeItem("gn_palette")
        if (choice === "default") localStorage.removeItem(key)
        else localStorage.setItem(key, choice)
      } catch {}
      if (selection !== "store" && document.querySelector(".store-search")) {
        location.replace(current)
        return
      }
      if (current.href !== location.href) history.replaceState(history.state, "", current)
      delete root.dataset.palette
      apply(choice)
      window.dispatchEvent(new Event("gn-design-change"))
      modal.close()
    })
    function add(target, iconOnly = false) {
      if (!target) return
      const button = document.createElement("button")
      button.type = "button"
      button.className = "design-open"
      button.setAttribute("aria-label", title)
      button.setAttribute("aria-haspopup", "dialog")
      button.title = title
      button.innerHTML = '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M12 3a9 9 0 1 0 0 18c2 0 2.8-1.6 1.7-3.1-1.5-2.2-.4-4.1 2.1-4.1H18c2.1 0 3-1.4 3-3C21 6.7 16.8 3 12 3Z"/><circle cx="7" cy="12" r=".7"/><circle cx="10" cy="8" r=".7"/><circle cx="15" cy="8" r=".7"/></svg>' + (iconOnly ? "" : label)
      button.onclick = () => {
        // The mobile menu collapses when the dialog takes focus.
        if (target === nav) document.getElementById("navToggle")?.focus()
        for (const item of modal.querySelectorAll("[data-choice]")) {
          item.setAttribute("aria-pressed", String(item.dataset.choice === selection))
        }
        modal.showModal()
      }
      if (iconOnly) target.prepend(button)
      else target.append(button)
    }
    const nav = document.getElementById("siteNav")
    if (nav && (selection === "store" || !document.querySelector(".store-search"))) {
      add(document.querySelector(".nav-tools"), true)
      add(nav)
    }
    add(document.querySelector(".foot-copy, .nf .actions, .navr"))
  })
})()
