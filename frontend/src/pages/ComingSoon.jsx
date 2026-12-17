import PageActions from "../components/PageActions";

export default function ComingSoon({ title, icon }) {
  return (
    <>
      <main className="mx-auto max-w-5xl px-4 py-10 md:px-8 md:py-16">
        <section className="rounded-2xl border border-outline-variant/60 bg-surface-container-lowest px-6 py-16 text-center">
          <span aria-hidden="true" className="material-symbols-outlined rounded-2xl bg-primary-container p-4 text-[32px] text-primary">
            {icon}
          </span>
          <p className="mt-6 text-sm font-medium text-primary">Coming soon</p>
          <h1 className="mt-2 text-2xl font-semibold text-on-surface">{title}</h1>
          <p className="mt-3 text-sm text-on-surface-variant">
            {title} is not available yet. Check back for updates.
          </p>
            <div className="mt-6 flex justify-center">
              <PageActions buttonLabel="Dashboard" buttonIcon="dashboard" buttonTo="/admin" />
            </div>
        </section>
      </main>
    </>
  );
}
