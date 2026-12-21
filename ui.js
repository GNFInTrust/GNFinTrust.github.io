// A preview stays in this tab; normal visits use the default design.
;(() => {
  const url = new URL(location.href)
  let ui = url.searchParams.get("ui")
  try {
    if (ui === "default") sessionStorage.removeItem("gn_ui")
    if (ui === "chitaj-gorod") sessionStorage.setItem("gn_ui", ui)
    if (!ui) ui = sessionStorage.getItem("gn_ui")
  } catch {}
  const palette = url.searchParams.get("palette")
  let color = palette
  try {
    if (palette === "original") sessionStorage.removeItem("gn_palette")
    if (!palette) color = sessionStorage.getItem("gn_palette")
    if (palette && palette !== "original") sessionStorage.setItem("gn_palette", palette)
  } catch {}
  const legacy = ui === "chitaj-gorod"
  if (!legacy && ["pine", "cobalt", "plum"].includes(color)) {
    document.documentElement.dataset.palette = color
  }

  const tools = document.querySelector(".nav-tools")
  const search = document.getElementById("searchWrap")
  const query = search?.querySelector("input")
  let originalPlaceholder
  const extras = document.getElementById("store-home")
  const ky = GN_LANG === "ky"
  const sheet = document.createElement("link")
  sheet.rel = "stylesheet"
  sheet.href = "chitaj-gorod.css"
  const searchSlot = document.createComment("catalog search")
  const login = document.querySelector(".nav-account")
  function syncAccount() {
    const account = document.querySelector(".store-account")
    account.href = login.href
    account.querySelector("span").textContent = login.pathname.endsWith("/login.html")
      ? (ky ? "Кирүү" : "Войти")
      : (ky ? "Менин сатып алууларым" : "Мои покупки")
  }
  const accountObserver = new MutationObserver(syncAccount)

  // Use the public catalog cache on pages without a live product grid.
  function setupSearch(form) {
    const input = form.querySelector("input")
    const panel = document.createElement("nav")
    panel.className = "store-suggestions"
    panel.hidden = true
    panel.setAttribute("aria-label", ky ? "Ыкчам шилтемелер" : "Быстрые ссылки")
    form.append(panel)
    const shortcuts = [
      ["catalog.html?type=webinar", ky ? "Вебинарлар" : "Вебинары"],
      ["catalog.html?type=course", ky ? "Курстар" : "Курсы"],
      ["meet.html?kind=seminar#book", ky ? "Семинарлар" : "Семинары"],
      ["meet.html?kind=consult#book", "Консультация"]
    ]
    function link(href, title) {
      const item = document.createElement("a")
      item.href = href
      item.textContent = title
      panel.append(item)
    }
    let products
    function refresh() {
      const term = input.value.trim().toLowerCase().replaceAll("ё", "е")
      panel.replaceChildren()
      if (!term) {
        for (const shortcut of shortcuts) link(...shortcut)
      } else if (!search) {
        if (!products) {
          try { products = JSON.parse(localStorage.getItem("gn_products_cache")) } catch {}
          if (!Array.isArray(products)) products = []
        }
        for (const product of products) {
          if (!product?.id || DEMO_IDS[product.id] || !["course", "webinar"].includes(product.type)) continue
          const title = locTitle(product)
          if (typeof title !== "string" || !title.toLowerCase().replaceAll("ё", "е").includes(term)) continue
          link("catalog.html?q=" + encodeURIComponent(title.slice(0, 80)), title)
          if (panel.childElementCount === 4) break
        }
        link("catalog.html?q=" + encodeURIComponent(input.value.trim()), ky ? "Каталогдон издөө" : "Искать в каталоге")
      }
      panel.hidden = !panel.childElementCount
    }
    for (const type of ["focusin", "click", "input"]) {
      form.addEventListener(type, event => {
        if (event.target === input) refresh()
      })
    }
    form.addEventListener("focusout", event => {
      if (!form.contains(event.relatedTarget)) panel.hidden = true
    })
    form.addEventListener("submit", () => { panel.hidden = true })
    form.addEventListener("keydown", event => {
      if (panel.hidden) return
      if (event.key === "Escape") {
        event.preventDefault()
        input.focus()
        panel.hidden = true
      } else if (event.key === "ArrowDown" || event.key === "ArrowUp") {
        const next = event.key === "ArrowDown" ? event.target.nextElementSibling : event.target.previousElementSibling
        event.preventDefault()
        if (event.target === input) {
          const item = event.key === "ArrowDown" ? panel.firstElementChild : panel.lastElementChild
          item.focus()
        } else if (panel.contains(event.target)) {
          (next || input).focus()
        }
      }
    })
  }

  function mount() {
    if (!sheet.isConnected) document.head.append(sheet)
    sheet.media = "all"
    const label = ky ? "Каталогдон издөө" : "Поиск по каталогу"
    tools.insertAdjacentHTML("beforebegin", `
      <a class="store-catalog" href="catalog.html"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6h18M3 12h18M3 18h18"/></svg>Каталог</a>
      <form role="search" class="store-search" action="catalog.html">
        <input type="search" name="q" maxlength="80" placeholder="${label}" aria-label="${label}">
        <button aria-label="${label}"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10" cy="10" r="7"/><path d="m16 16 5 5"/></svg></button>
      </form>`)
    // Keep the catalog's live filter, clear button, URL sync and active category.
    if (search) {
      const form = document.querySelector(".store-search")
      originalPlaceholder = query.placeholder
      query.placeholder = label
      search.before(searchSlot)
      form.querySelector("input").replaceWith(search)
      form.addEventListener("submit", event => {
        event.preventDefault()
        document.getElementById("results").scrollIntoView()
      })
    }
    if (!legacy) setupSearch(document.querySelector(".store-search"))
    const icons = [
      "M3 10 12 3l9 7v11h-6v-7H9v7H3Z",
      "M12 6Q8 3 2 4v15q6-1 10 2 4-3 10-2V4q-6-1-10 2v15",
      "M3 5h18v16H3ZM7 3v4m10-4v4M3 10h18m-13 5 3 3 5-5",
      "M3 4h18v13H3ZM1 21h22"
    ]
    document.querySelectorAll("#siteNav > a:not(.btn,.nav-out)").forEach((link, i) => {
      link.insertAdjacentHTML("afterbegin", `<svg class="store-icon" aria-hidden="true" viewBox="0 0 24 24"><path d="${icons[i]}"/></svg>`)
    })

    if (extras) {
      document.querySelector(".hero").append(extras.content.cloneNode(true))
      syncAccount()
      accountObserver.observe(login, { attributes: true, attributeFilter: ["href"] })
    }
    if (!legacy) return
    const reset = document.createElement("a")
    reset.textContent = ky ? "Негизги дизайн" : "Обычный дизайн"
    reset.href = "index.html?ui=default"
    document.querySelector(".foot-copy").append(reset)
  }

  function syncStore() {
    const enabled = legacy || document.documentElement.dataset.edition === "store"
    if (enabled === (sheet.isConnected && sheet.media === "all")) return
    if (enabled) {
      mount()
      return
    }
    accountObserver.disconnect()
    if (search) {
      query.placeholder = originalPlaceholder
      searchSlot.replaceWith(search)
    }
    document.querySelectorAll(".store-catalog, .store-search, .store-icon, .store-aside, .store-categories").forEach(node => node.remove())
    sheet.media = "not all"
  }
  syncStore()
  window.addEventListener("gn-design-change", syncStore)
})()
