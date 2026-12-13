export function StatCard(props: { title: string; value: string | number }) {
  return (
    <article className="min-w-0 rounded-xl border border-[#ded5cb] bg-white p-5">
      <h2 className="text-sm font-medium text-[#765341]">{props.title}</h2>
      <p className="mt-2 text-2xl font-semibold break-words">{props.value}</p>
    </article>
  );
}
