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

const product = { title: "Учёт", price: 500 }
assert.equal(await write("products/example", product, true), 200)
const order = {
  itemId: "example", itemTitle: product.title, price: product.price,
  method: "Email", contact: "demo@example.com", buyer: "",
  pay: "request", status: "new", createdAt: new Date().toISOString(),
}
assert.equal(await write("orders", order), 200)
const tools = { type: "gntools", itemTitle: "GN Tools", contact: order.contact, price: 500, status: "new" }
assert.equal(await write("orders", tools), 200)
assert.equal(await write("orders", { ...tools, contact: "" }), 403)
for (const change of [{ price: 400 }, { itemTitle: "Old title" }, { contact: "  " }, { method: "" }]) {
  assert.equal(await write("orders", { ...order, ...change }), 403, JSON.stringify(change))
}
console.log("Order validation passed")
