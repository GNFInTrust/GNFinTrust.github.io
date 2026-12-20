// Run with: firebase emulators:exec --project demo-gnfintrust --only firestore "node tests/orders.mjs"
import assert from "node:assert/strict"

const host = process.env.FIRESTORE_EMULATOR_HOST
assert.match(host || "", /^(localhost|127\.0\.0\.1):\d+$/, "Requires the local Firestore emulator")
const root = "http://" + host + "/v1/projects/demo-gnfintrust/databases/(default)/documents"

async function write(path, values, seed = false) {
  const fields = {}
  for (const [key, value] of Object.entries(values)) {
    fields[key] = typeof value === "number" ? { integerValue: value } : { stringValue: value }
  }
  const response = await fetch(root + "/" + path, {
    method: seed ? "PATCH" : "POST",
    headers: { "Content-Type": "application/json", ...(seed ? { Authorization: "Bearer owner" } : {}) },
    body: JSON.stringify({ fields }),
  })
  return response.status
}

const product = { title: "Учёт", price: 500, type: "course" }
assert.equal(await write("products/example", product, true), 200)
const order = {
  itemId: "example", itemTitle: product.title, price: product.price,
  method: "Email", contact: "demo@example.com", buyer: "Айзат", question: "Как оплатить?",
  pay: "request", status: "new", createdAt: new Date().toISOString(),
}
const tools = { type: "gntools", itemTitle: "GN Tools", contact: order.contact, price: 500, status: "new" }
assert.equal(await write("orders", tools), 200)
assert.equal(await write("orders", { ...tools, contact: "" }), 403)

const prefix = "projects/demo-gnfintrust/databases/(default)/documents/"
const key = () => crypto.randomUUID().replaceAll("-", "")
async function submit(change = {}, clientKey = key(), withLimit = true) {
  const id = key().slice(0, 20)
  function set(path, values, timestamp) {
    const fields = {}
    for (const [name, value] of Object.entries(values)) {
      fields[name] = typeof value === "number" ? { integerValue: value } : { stringValue: value }
    }
    return {
      update: { name: prefix + path, fields },
      updateTransforms: [{ fieldPath: timestamp, setToServerValue: "REQUEST_TIME" }],
    }
  }
  const writes = [set("orders/" + id, { ...order, clientKey, ...change }, "receivedAt")]
  if (withLimit) writes.push(set("orderLimits/" + clientKey, { orderId: id }, "at"))
  const r = await fetch(root + ":commit", {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ writes }),
  })
  if (!r.ok && r.status !== 403) throw Error(await r.text())
  return { status: r.status, id }
}
const browser = key()
const first = await submit({}, browser)
assert.equal(first.status, 200)
assert.equal((await submit({}, browser)).status, 403, "cooldown")
assert.equal((await submit({}, key(), false)).status, 403, "missing rate limit")
assert.equal((await submit({ method: "WhatsApp", contact: "+996700123456" })).status, 200)
for (const change of [{ price: 400 }, { itemTitle: "Old title" }, { contact: "  " }, { method: "" },
  { itemId: "unknown" }, { buyer: "  " }, { question: "x".repeat(601) }, { note: "fake" },
  { method: "WhatsApp" }, { status: "paid" }, { clientKey: key() }]) {
  assert.equal((await submit(change)).status, 403, JSON.stringify(change))
}
const url = root + "/orders/" + first.id
assert.equal((await fetch(url)).status, 403)
assert.equal((await fetch(root + "/orderLimits/" + browser)).status, 403)
function auth(uid) {
  const encode = value => Buffer.from(JSON.stringify(value)).toString("base64url")
  const token = encode({ alg: "none" }) + "." + encode({ sub: uid, user_id: uid, aud: "demo-gnfintrust", iat: 1, exp: 4102444800 }) + "."
  return { Authorization: "Bearer " + token, "Content-Type": "application/json" }
}
const admin = auth("admin")
const customer = auth("customer")
assert.equal((await fetch(root + "/users/admin", {
  method: "PATCH", headers: { Authorization: "Bearer owner", "Content-Type": "application/json" },
  body: JSON.stringify({ fields: { admin: { booleanValue: true } } }),
})).status, 200)
assert.equal((await fetch(url, { headers: customer })).status, 403)
assert.equal((await fetch(url, { headers: admin })).status, 200)
for (const headers of [customer, admin]) {
  const res = await fetch(url + "?updateMask.fieldPaths=status&updateMask.fieldPaths=note", {
    method: "PATCH", headers, body: JSON.stringify({ fields: {
      status: { stringValue: "contacted" }, note: { stringValue: "test" },
    } }),
  })
  assert.equal(res.status, headers === admin ? 200 : 403)
}
console.log("Order validation, cooldown and admin access passed")

const content = root + "/productContent/example"
assert.equal(await write("productContent/example", { video: "private" }, true), 200)
const grant = purchases => JSON.stringify({ fields: {
  purchases: { arrayValue: { values: purchases.map(stringValue => ({ stringValue })) } },
} })
const profile = root + "/users/customer"
async function setPurchases(headers, values) {
  return (await fetch(profile, { method: "PATCH", headers, body: grant(values) })).status
}
assert.equal(await setPurchases(customer, ["example"]), 403)
assert.equal(await setPurchases(customer, []), 200)
assert.equal(await setPurchases(customer, ["example"]), 403)
assert.equal((await fetch(content, { headers: customer })).status, 403)
assert.equal(await setPurchases(admin, ["example"]), 200)
assert.equal((await fetch(content, { headers: customer })).status, 200)
assert.equal((await fetch(content)).status, 403)
console.log("Paid content access passed")
