import { formatDate, formatRupiah, formatTime } from "@/lib/format";
import { itemTotal } from "@/lib/pricing";
import type { Order, Settings } from "@/types";

const methodLabels = { tunai: "Tunai", qris: "QRIS" };

function Row({
  label,
  value,
  strong,
}: {
  label: string;
  value: string;
  strong?: boolean;
}) {
  return (
    <div
      className={
        strong
          ? "flex justify-between gap-3 text-base font-extrabold"
          : "flex justify-between gap-3"
      }
    >
      <dt>{label}</dt>
      <dd className="tabular-nums">{value}</dd>
    </div>
  );
}

/** Dipakai untuk tampilan layar dan cetak, lebar kertas struk 80 mm. */
export function Receipt({
  order,
  settings,
}: {
  order: Order;
  settings: Settings;
}) {
  const { payment, discount } = order;
  const customer =
    order.type === "dine_in"
      ? `Dine-in, meja ${order.tableNumber}`
      : ["Takeaway", order.customerName].filter(Boolean).join(", ");
  const divider = "border-t border-dashed border-black/50 pt-2";

  return (
    <div className="mx-auto w-full max-w-[72mm] space-y-2 bg-white text-[13px] leading-snug text-black">
      <div className="text-center">
        <p className="text-lg font-extrabold">{settings.storeName}</p>
        <p>{settings.address}</p>
      </div>
      <div className={divider}>
        <p className="text-base font-extrabold">Pesanan {order.number}</p>
        <p>
          {formatDate(order.createdAt)}, {formatTime(order.createdAt)} WIB
        </p>
        <p className="break-words">{customer}</p>
      </div>
      <ul className={`${divider} space-y-1.5`}>
        {order.items.map((item) => (
          <li key={item.id} className="flex break-inside-avoid gap-2">
            <span className="shrink-0 tabular-nums">{item.quantity}x</span>
            <span className="flex-1">
              <span className="block font-semibold">{item.name}</span>
              {item.modifiers.map((modifier) => (
                <span key={modifier.name} className="block">
                  {modifier.name}
                  {modifier.priceDelta > 0 &&
                    ` +${formatRupiah(modifier.priceDelta)}`}
                </span>
              ))}
            </span>
            <span className="tabular-nums">{formatRupiah(itemTotal(item))}</span>
          </li>
        ))}
      </ul>
      <dl className={`${divider} space-y-0.5`}>
        <Row label="Subtotal" value={formatRupiah(order.subtotal)} />
        {discount && (
          <Row
            label={
              discount.type === "percent"
                ? `Diskon ${discount.value}%`
                : "Diskon"
            }
            value={formatRupiah(-order.discountAmount)}
          />
        )}
        <Row
          label={`Pajak ${order.taxPercent}%`}
          value={formatRupiah(order.taxAmount)}
        />
        <Row label="Total" value={formatRupiah(order.total)} strong />
      </dl>
      <dl className={`${divider} space-y-0.5`}>
        <Row
          label={methodLabels[payment.method]}
          value={formatRupiah(payment.received)}
        />
        {payment.method === "tunai" && (
          <Row label="Kembalian" value={formatRupiah(payment.change)} />
        )}
      </dl>
      <p className={`${divider} text-center`}>Terima kasih</p>
    </div>
  );
}
