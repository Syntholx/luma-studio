import { current } from "./accounts.ts";
import { orderDb, transaction } from "./db.ts";
import { problem, readBody } from "./http.ts";

const stages = ["Pending", "Processing", "Shipped", "Delivered"] as const;
type Status = (typeof stages)[number];

function isStatus(value: unknown): value is Status {
  return stages.some((stage) => stage === value);
}

// Creation already records the initial event, including for pre-upgrade orders.
export function fulfilment(orderId: string, createdAt: string) {
  const events = orderDb
    .prepare(
      `
    SELECT Status, ChangedAt FROM OrderStatusEvents
    WHERE OrderId = ? ORDER BY EventId
  `,
    )
    .all(orderId);
  const statusHistory: { status: Status; changedAt: string }[] = [
    { status: "Pending", changedAt: createdAt },
  ];
  for (const event of events) {
    if (!isStatus(event.Status) || typeof event.ChangedAt !== "string")
      throw new Error("Invalid order status event");
    statusHistory.push({ status: event.Status, changedAt: event.ChangedAt });
  }
  const status = statusHistory[statusHistory.length - 1].status;
  return {
    status,
    nextStatus: stages[stages.indexOf(status) + 1] ?? null,
    statusHistory,
  };
}

export async function changeOrderStatus(req: Request, orderId: string) {
  const admin = await current(req);
  if (!admin) return problem(401, "not_authenticated", "Sign in to continue.");
  if (!admin.IsAdmin)
    return problem(403, "forbidden", "Administrator access required.");
  const { expectedStatus, status } = await readBody(req);
  if (!isStatus(expectedStatus) || !isStatus(status))
    return problem(
      400,
      "invalid_status",
      "Provide a valid expected and target status.",
    );

  return transaction(orderDb, () => {
    const now = Date.now();
    const row = orderDb
      .prepare(
        `
      SELECT json_extract(ResponseJson, '$.createdAt') AS CreatedAt
      FROM Orders WHERE OrderId = ? AND ExpiresAt > ?
    `,
      )
      .get(orderId, now);
    if (!row)
      return problem(404, "order_not_found", "Order not found or expired.");
    const createdAt = String(row.CreatedAt);
    const state = fulfilment(orderId, createdAt);
    if (expectedStatus !== state.status)
      return problem(
        409,
        "stale_status",
        "The order status changed. Refresh the order.",
      );
    if (status !== state.nextStatus)
      return problem(
        409,
        "invalid_transition",
        "Only the next fulfilment stage is allowed.",
      );

    orderDb
      .prepare(
        `
      INSERT INTO OrderStatusEvents (OrderId, Status, ChangedAt, ActorId)
      VALUES (?, ?, ?, ?)
    `,
      )
      .run(orderId, status, new Date(now).toISOString(), admin.Id);
    return Response.json(fulfilment(orderId, createdAt));
  });
}
