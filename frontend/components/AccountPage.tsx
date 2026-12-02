import {formatPrice} from "../format-price.ts";

export function AccountPage(props: { email: string }) {

    const orders = [{
        orderId: "DEMO-001", createdAt: "2026-12-02T18:00:00Z", currency: "EUR", grandTotal: 311, items: [{
            productId: 1,
            variantId: 202,
            name: "Aura Bracelet",
            size: "M",
            unitPrice: 94.5,
            quantity: 2,
            lineTotal: 189,


        }, {
            productId: 2,
            variantId: 201,
            name: "Sol Necklace",
            size: "One size",
            unitPrice: 122,
            quantity: 1,
            lineTotal: 122,
        }
        ]
    }, {
        orderId: "DEMO-002", createdAt: "2026-12-02T18:00:00Z", currency: "EUR", grandTotal: 198.99, items: [{
            productId: 1,
            variantId: 202,
            name: "Aura Bracelet",
            size: "M",
            unitPrice: 94.5,
            quantity: 2,
            lineTotal: 189,
        }]
    }]


    return (
        <section className="max-w-[480px] py-[48px] items-center mx-auto">
            <div className="flex items-center gap-4">
                <div className="grid size-[56px] shrink-0 place-items-center rounded-full bg-[#efe7dd]">
                    <img src="/images/icons/user.svg" alt="" className="size-7"/>
                </div>
                <h1 className="text-[28px] font-semibold">My Account</h1>
            </div>
            <p className="mt-[24px]">Email address:</p>
            <p className="font-[600]">{props.email}</p>
            <section className="mt-8">
                <h2 className="mb-4 text-[22px] font-semibold">Order History</h2>
                {orders.length === 0 && <p>You haven't placed any orders yet</p>}
                <div className="grid gap-3">
                    {orders.map((order) => (
                        <article key={order.orderId} className="min-w-0 rounded-xl border border-[#ded5cb] bg-white p-4">
                            <h3 className="wrap-anywhere text-base font-semibold">{order.orderId}</h3>
                            <p className="text-sm text-[#6b6259]">
                                {new Date(order.createdAt).toLocaleDateString('en-GB', {
                                    day: 'numeric',
                                    month: 'short',
                                    year: 'numeric',
                                })}
                            </p>
                            <ul className="mt-4 grid gap-2">
                                {order.items.map((item) => (
                                    <li key={item.variantId}>
                                        <span>{item.name}</span>
                                        <span className="block text-sm text-[#6b6259]">
                                            Size {item.size} · Qty {item.quantity}
                                        </span>
                                    </li>
                                ))}
                            </ul>
                            <p className="mt-4 flex items-baseline justify-between gap-3 border-t border-[#ded5cb] pt-3">
                                <span>Total</span>
                                <span className="text-lg font-semibold">{formatPrice(order.grandTotal)}</span>
                            </p>
                        </article>
                    ))}
                </div>
            </section>
        </section>

    );
}
