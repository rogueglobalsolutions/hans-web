import { shippingMethodLabel, type AdminOrderDetail } from './utils'

// A one-page packing slip for the person packing the parcel: what goes in the box and where it goes.
// Prices are left off on purpose; the slip travels with the parcel.

const escape = (value: string) =>
  value.replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch]!)

function slipHtml(order: AdminOrderDetail) {
  const { address1, address2, city, state, zipCode, country } = order.shippingAddress
  const address = [address1, address2, [city, state, zipCode].filter(Boolean).join(', '), country]
    .filter((line): line is string => Boolean(line && line.trim()))
    .map(escape)
    .join('<br>')
  const units = order.items.reduce((sum, item) => sum + item.quantity, 0)
  const rows = order.items
    .map(
      (item) => `<tr>
        <td class="box"><span></span></td>
        <td class="qty">${item.quantity}</td>
        <td>${escape(item.productName)}${
          item.variantLabel && item.variantLabel !== 'Default' ? `<div class="sub">${escape(item.variantLabel)}</div>` : ''
        }</td>
        <td class="sku">${item.sku ? escape(item.sku) : '—'}</td>
      </tr>`,
    )
    .join('')
  const placed = new Date(order.paidAt ?? order.createdAt).toLocaleDateString('en-US', { dateStyle: 'medium' })

  return `<!doctype html><html><head><meta charset="utf-8"><title>Packing slip ${escape(order.orderNumber)}</title>
<style>
  @page { size: letter; margin: 0.6in; }
  * { box-sizing: border-box; }
  body { font-family: Arial, Helvetica, sans-serif; color: #0e1a33; margin: 0; font-size: 13px; }
  header { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #16305c; padding-bottom: 12px; }
  .brand { font-size: 20px; font-weight: 700; color: #16305c; letter-spacing: 0.02em; }
  .brand small { display: block; font-size: 11px; font-weight: 400; color: #5f6b82; letter-spacing: 0; margin-top: 2px; }
  .order { text-align: right; }
  .order strong { display: block; font-size: 18px; font-family: 'Courier New', monospace; }
  .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 24px; margin: 18px 0; }
  h2 { font-size: 11px; text-transform: uppercase; letter-spacing: 0.08em; color: #5f6b82; margin: 0 0 6px; }
  .addr { font-size: 15px; line-height: 1.4; }
  table { width: 100%; border-collapse: collapse; margin-top: 6px; }
  th { text-align: left; font-size: 11px; text-transform: uppercase; letter-spacing: 0.06em; color: #5f6b82; border-bottom: 1px solid #0e1a33; padding: 6px 8px; }
  td { padding: 10px 8px; border-bottom: 1px solid #d5dae3; vertical-align: top; font-size: 14px; }
  .box { width: 36px; } .box span { display: inline-block; width: 16px; height: 16px; border: 1.5px solid #0e1a33; border-radius: 2px; }
  .qty { width: 48px; font-weight: 700; font-size: 16px; }
  .sku { width: 150px; font-family: 'Courier New', monospace; font-size: 12px; }
  .sub { color: #5f6b82; font-size: 12px; margin-top: 2px; }
  .total { margin-top: 10px; font-weight: 700; }
  .notes { margin-top: 18px; padding: 10px 12px; border: 1px solid #d5dae3; border-radius: 4px; }
  .sign { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 24px; margin-top: 40px; }
  .sign div { border-top: 1px solid #0e1a33; padding-top: 4px; font-size: 11px; color: #5f6b82; }
</style></head><body>
  <header>
    <div class="brand">HANS BIOMED<small>Packing slip</small></div>
    <div class="order">Order<strong>${escape(order.orderNumber)}</strong>${escape(placed)}</div>
  </header>
  <div class="grid">
    <div><h2>Ship to</h2><div class="addr"><strong>${escape(order.customer.name)}</strong><br>${address || 'No shipping address'}</div>
      ${order.customerPhone ? `<div style="margin-top:4px">${escape(order.customerPhone)}</div>` : ''}</div>
    <div><h2>Shipping</h2><div>${order.shippingMethod ? escape(shippingMethodLabel(order.shippingMethod)) : '—'}</div>
      ${order.trackingNumber ? `<h2 style="margin-top:12px">Tracking</h2><div style="font-family:'Courier New',monospace">${escape(order.trackingNumber)}</div>` : ''}</div>
  </div>
  <h2>In this box</h2>
  <table>
    <thead><tr><th></th><th>Qty</th><th>Product</th><th>SKU</th></tr></thead>
    <tbody>${rows}</tbody>
  </table>
  <div class="total">${units} ${units === 1 ? 'unit' : 'units'} in total</div>
  ${order.notes ? `<div class="notes"><h2>Order note</h2>${escape(order.notes)}</div>` : ''}
  <div class="sign"><div>Packed by</div><div>Checked by</div><div>Date</div></div>
</body></html>`
}

/** Prints the slip from a hidden frame, so no pop-up window is needed. */
export function printPackingSlip(order: AdminOrderDetail) {
  const frame = document.createElement('iframe')
  frame.setAttribute('aria-hidden', 'true')
  frame.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0'
  document.body.appendChild(frame)
  const doc = frame.contentDocument
  if (!doc || !frame.contentWindow) {
    frame.remove()
    return
  }
  doc.open()
  doc.write(slipHtml(order))
  doc.close()
  const win = frame.contentWindow
  win.addEventListener('afterprint', () => setTimeout(() => frame.remove(), 0))
  setTimeout(() => {
    win.focus()
    win.print()
  }, 50)
}

export { slipHtml as packingSlipHtml }
