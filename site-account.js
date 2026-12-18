try {
  const { firebaseConfig } = await import("./firebase-config.js")
  if (firebaseConfig.apiKey.startsWith("PASTE_")) throw new Error("not configured")
  const { initializeApp } = await import("https://www.gstatic.com/firebasejs/10.12.0/firebase-app.js")
  const authMod = await import("https://www.gstatic.com/firebasejs/10.12.0/firebase-auth.js")
  const fsMod = await import("https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js")
  const app = initializeApp(firebaseConfig)

  const auth = authMod.getAuth(app)
  const db = fsMod.getFirestore(app)
  const navAdmin = document.getElementById("navAdmin")
  const navLogin = document.getElementById("navLogin")
  const navSignup = document.getElementById("navSignup")
  const navOut = document.getElementById("navOut")
  authMod.onAuthStateChanged(auth, async (user) => {
    if (user) {
      navLogin.textContent = "Кабинет"
      navLogin.href = "members.html"
      navSignup.style.display = "none"
      navOut.style.display = ""
      localStorage.setItem("gn_auth", "1")
      localStorage.setItem("gn_email", user.email || "")
      try {
        const u = await fsMod.getDoc(fsMod.doc(db, "users", user.uid))
        const isAdmin = u.exists() && u.data().admin === true
        navAdmin.style.display = isAdmin ? "" : "none"
        localStorage.setItem("gn_admin", isAdmin ? "1" : "0")
      } catch (x) { navAdmin.style.display = "none"; localStorage.setItem("gn_admin", "0") }
    } else {
      navLogin.textContent = "Вход"
      navLogin.href = "login.html"
      navSignup.style.display = ""
      navOut.style.display = "none"
      navAdmin.style.display = "none"
      localStorage.setItem("gn_auth", "0")
      localStorage.setItem("gn_admin", "0")
      localStorage.removeItem("gn_email")
    }
  })
  navOut.addEventListener("click", async (e) => {
    e.preventDefault()
    localStorage.setItem("gn_auth", "0")
    localStorage.setItem("gn_admin", "0")
    localStorage.removeItem("gn_email")
    await authMod.signOut(auth)
  })

  const adminModal = document.getElementById("adminModal")
  const adminFrame = document.getElementById("adminFrame")
  navAdmin.addEventListener("click", (e) => {
    e.preventDefault()
    if (!adminFrame.src) adminFrame.src = "admin.html"
    adminModal.classList.add("on")
    requestAnimationFrame(() => adminModal.classList.add("show"))
    document.body.style.overflow = "hidden"
  })
  function closeAdmin() {
    adminModal.classList.remove("show")
    document.body.style.overflow = ""
    setTimeout(() => adminModal.classList.remove("on"), 250)
  }
  document.getElementById("adminClose").addEventListener("click", closeAdmin)
  adminModal.addEventListener("click", (e) => { if (e.target === adminModal) closeAdmin() })

} catch (e) { /* без Firebase шапка остаётся как есть */ }
