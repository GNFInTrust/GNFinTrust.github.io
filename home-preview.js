// Shareable homepage studies. Choosing a study never changes the saved site design.
;(() => {
  const root = document.documentElement
  const lower = new URL(location.href).searchParams.get("lower")
  const choices = ["original", "a", "b", "c"]
  const preview = root.hasAttribute("data-main") && choices.includes(lower)
  const ky = window.GN_LANG === "ky"

  if (preview) {
    const sheet = document.createElement("link")
    const stylesReady = new Promise(resolve => { sheet.onload = resolve })
    window.addEventListener("DOMContentLoaded", () => stylesReady.then(start), {once:true})
    sheet.rel = "stylesheet"
    sheet.href = "home-preview.css"
    document.head.append(sheet)
  }

  window.addEventListener("DOMContentLoaded", () => {
    const dialog = document.querySelector(".design-dialog")
    if (dialog) {
      const link = document.createElement("a")
      link.className = "compare-home"
      link.href = "?design=default&lower=b#how-it-works"
      link.textContent = ky ? "Башкы беттин варианттарын салыштыруу" : "Сравнить варианты главной страницы"
      dialog.append(link)
    }
  })

  function start() {
    const main = document.getElementById("main")
    const header = document.getElementById("siteHeader")
    const names = ky ? ["Азыркы", "Контраст", "Галерея", "Команда"] : ["Текущий", "Контраст", "Галерея", "Команда"]
    const title = ky ? "Башкы беттин варианттары" : "Варианты главной"
    const bar = document.createElement("div")
    bar.className = "home-compare"
    bar.innerHTML = `
      <div class="compare-inner">
        <strong>${title}</strong>
        <div role="group" aria-label="${title}">
          ${choices.map((id, i) => `<button type="button" data-option="${id}" aria-label="${i ? id.toUpperCase() + ' · ' : ''}${names[i]}">${i ? id.toUpperCase() : names[i]}${i ? `<span>${names[i]}</span>` : ""}</button>`).join("")}
        </div>
        <button class="compare-close" type="button" aria-label="${ky ? "Жабуу" : "Закрыть просмотр"}">
          <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M4 4l12 12m0-12L4 16"/></svg>
        </button>
      </div>`
    header.after(bar)
    root.setAttribute("data-comparing", "")

    // Reuse the translated homepage copy, original photos and booking URL.
    const originals = [...main.querySelectorAll(".prep, #team, .questions")]
    const booking = main.querySelector(".hero .btn-primary")
    let sections = originals
    let activePerson = 1
    const arrow = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 12h16m-7-7 7 7-7 7"/></svg>'

    function action() {
      const link = booking.cloneNode(true)
      link.insertAdjacentHTML("beforeend", arrow)
      return link
    }

    function gallery(team) {
      const people = [...team.querySelectorAll(".tcard")]
      const portrait = document.createElement("div")
      portrait.className = "featured-portrait"
      team.querySelector("h2").before(portrait)
      function select(i) {
        activePerson = i
        const img = people[i].querySelector("img")
        portrait.replaceChildren()
        if (img) {
          const copy = img.cloneNode()
          copy.removeAttribute("onerror")
          portrait.append(copy)
        }
        people.forEach((person, j) => {
          person.querySelector("button").setAttribute("aria-expanded", String(i === j))
          person.querySelector("p").hidden = i !== j
        })
      }
      people.forEach((person, i) => {
        const heading = person.querySelector("h3")
        const button = document.createElement("button")
        button.type = "button"
        button.textContent = heading.textContent
        button.insertAdjacentHTML("beforeend", arrow)
        person.querySelector("p").id = "team-bio-" + i
        button.setAttribute("aria-controls", "team-bio-" + i)
        button.onclick = () => select(i)
        heading.replaceChildren(button)
      })
      select(activePerson)
    }

    function render(id) {
      const compare = id !== "original"
      const next = compare ? originals.map(node => node.cloneNode(true)) : originals
      const [steps, team, faq] = next
      main.querySelector(".preview-booking")?.remove()
      if (compare) root.dataset.lower = id
      else delete root.dataset.lower
      if (id === "a") {
        faq.querySelector("h2").after(action())
      } else if (id === "b") {
        const guide = steps.querySelector(".guide-link")
        steps.append(guide)
        steps.querySelector("h2").after(action())
        gallery(team)
        faq.querySelector("details").open = true
        const band = document.createElement("section")
        band.className = "preview-booking"
        band.innerHTML = '<div class="wrap"><h2></h2></div>'
        band.querySelector("h2").textContent = ky ? "Сурооңузду талкуулайлыбы?" : "Обсудим ваш вопрос?"
        band.firstChild.append(action())
        main.append(band)
      } else if (id === "c") {
        steps.querySelectorAll("li").forEach((li, i) => {
          const details = document.createElement("details")
          const summary = document.createElement("summary")
          summary.textContent = li.querySelector("h3").textContent
          details.append(summary, li.querySelector("p"))
          details.open = i === 0
          li.replaceChildren(details)
        })
        team.querySelector("h2").after(action())
      }
      if (sections !== next) sections.forEach((node, i) => node.replaceWith(next[i]))
      sections = next
      bar.querySelectorAll("[data-option]").forEach(button => {
        button.setAttribute("aria-pressed", String(button.dataset.option === id))
      })
    }

    // Keep the section being compared in view when the preceding content changes height.
    function change(id) {
      const top = bar.getBoundingClientRect().bottom
      const visible = sections.findLastIndex(section => section.getBoundingClientRect().top < top + (innerHeight - top) * .42)
      const url = new URL(location.href)
      if (id) url.searchParams.set("lower", id)
      else url.searchParams.delete("lower")
      if (visible >= 0) url.hash = ["how-it-works", "team", "catalog-cta"][visible]
      else url.hash = ""
      history.replaceState(history.state, "", url)
      render(id || "original")
      if (!id) {
        bar.remove()
        root.removeAttribute("data-comparing")
      }
      if (visible >= 0) sections[visible].scrollIntoView({behavior:"instant"})
    }
    function stop() {
      window.removeEventListener("gn-design-change", stop)
      change(null)
    }
    bar.onclick = event => {
      const option = event.target.closest("[data-option]")
      if (option && option.getAttribute("aria-pressed") !== "true") change(option.dataset.option)
      if (event.target.closest(".compare-close")) {
        stop()
        const opener = header.querySelector(".nav-tools .design-open")
        const focusTarget = opener?.offsetWidth ? opener : header.querySelector(".nav-toggle")
        focusTarget?.focus({preventScroll:true})
      }
    }
    window.addEventListener("gn-design-change", stop)
    render(lower)

    // On language reload, re-anchor after the translated text and web fonts have settled.
    const hash = location.hash
    if (["#how-it-works", "#team", "#catalog-cta"].includes(hash)) {
      const section = hash === "#how-it-works" ? sections[0] : document.querySelector(hash)
      const frame = () => new Promise(resolve => requestAnimationFrame(resolve))
      frame().then(() => document.fonts.ready).then(frame).then(frame).then(() => {
        if (section.isConnected && hash === location.hash) section.scrollIntoView({behavior:"instant"})
      })
    }
  }
})()
