window.addEventListener("DOMContentLoaded", () => {
    const ky = window.GN_LANG === "ky"
    const main = document.getElementById("main")
    const steps = main.querySelector(".prep")
    const team = main.querySelector("#team")
    const faq = main.querySelector(".questions")
    const booking = main.querySelector(".hero .btn-primary")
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
      select(1)
    }
    const guide = steps.querySelector(".guide-link")
    steps.append(guide)
    steps.querySelector("h2").after(action())
    gallery(team)
    faq.querySelector("details").open = true
    const band = document.createElement("section")
    band.className = "gallery-booking"
    band.innerHTML = '<div class="wrap"><h2></h2></div>'
    band.querySelector("h2").textContent = ky ? "Сурооңузду талкуулайлыбы?" : "Обсудим ваш вопрос?"
    band.firstChild.append(action())
    main.append(band)
    document.documentElement.setAttribute("data-gallery", "")
})
