export function SiteFooter() {
  return (
    <footer className="bg-coffee px-5 py-10 text-cream sm:px-12">
      <div className="mx-auto max-w-[1440px] text-sm leading-relaxed">
        <p>First Light is a fictional product and a portfolio project.</p>
        <p className="mt-2">
          Machine model:{' '}
          <a
            className="underline underline-offset-4"
            href="https://sketchfab.com/3d-models/willoughsby-coffee-maker-1-f6d95cb77fe74da494e440d7a523e7da"
          >
            Willoughsby Coffee Maker 1
          </a>{' '}
          by Kuba Wójcik,{' '}
          <a
            className="underline underline-offset-4"
            href="https://creativecommons.org/licenses/by/4.0/"
          >
            CC BY 4.0
          </a>
          , adapted.
        </p>
      </div>
    </footer>
  );
}
