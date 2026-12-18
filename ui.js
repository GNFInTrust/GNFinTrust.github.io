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
  if (ui !== "chitaj-gorod") {
    if (["pine", "cobalt", "plum"].includes(color)) document.documentElement.dataset.palette = color
    return
  }

  document.head.insertAdjacentHTML("beforeend", '<link rel="stylesheet" href="chitaj-gorod.css">')
  const ky = GN_LANG === "ky"
  const tools = document.querySelector(".nav-tools")
  const search = document.getElementById("searchWrap")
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
    form.querySelector("input").replaceWith(search)
    form.addEventListener("submit", event => {
      event.preventDefault()
      document.getElementById("results").scrollIntoView()
    })
  }
  const icons = [
    "M3 10 12 3l9 7v11h-6v-7H9v7H3Z",
    "M12 6Q8 3 2 4v15q6-1 10 2 4-3 10-2V4q-6-1-10 2v15",
    "M3 5h18v16H3ZM7 3v4m10-4v4M3 10h18m-13 5 3 3 5-5",
    "M3 4h18v13H3ZM1 21h22"
  ]
  document.querySelectorAll("#siteNav > a:not(.btn,.nav-out)").forEach((link, i) => {
    link.insertAdjacentHTML("afterbegin", `<svg aria-hidden="true" viewBox="0 0 24 24"><path d="${icons[i]}"/></svg>`)
  })

  const extras = document.getElementById("store-home")
  if (extras) {
    document.querySelector(".hero").append(extras.content)
    const account = document.querySelector(".store-account")
    account.href = document.querySelector(".nav-account").href
    if (account.pathname.endsWith("/login.html")) account.querySelector("span").textContent = "Войти"
  }
  const reset = document.createElement("a")
  reset.textContent = ky ? "Негизги дизайн" : "Обычный дизайн"
  reset.href = "index.html?ui=default"
  document.querySelector(".foot-copy").append(reset)
})()
