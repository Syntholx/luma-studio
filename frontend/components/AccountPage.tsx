export function AccountPage(props: { email: string }) {
  return (
    <section className="max-w-[480px] py-[48px] items-center mx-auto">
      <div className="flex items-center gap-4">
        <div className="grid size-[56px] shrink-0 place-items-center rounded-full bg-[#efe7dd]">
          <img src="/images/icons/user.svg" alt="" className="size-7" />
        </div>
        <h1 className="text-[28px] font-semibold">My Account</h1>
      </div>
      <p className="mt-[24px]">Email address:</p>
      <p className="font-[600]">{props.email}</p>
    </section>
  );
}
